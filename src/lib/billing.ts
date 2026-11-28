import "server-only";
import { and, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import type { LanguageModel } from "ai";
import { getDb, schema } from "./db";
import { newId } from "./ids";
import { plan as planInfo, provider as providerInfo, costMicros, type PlanId } from "./catalog";
import { composioKeySource } from "./integrations";
import { ingestEvents, polarConfigured, type PolarUsageEvent } from "./polar";
import { languageModel } from "./models";
import { decryptSecret } from "./vault";
import type { Agent, ModelKey, Workspace } from "./db/schema";

/**
 * Billing rules (per workspace, never per seat):
 * - Only MANAGED usage is billed: model calls on Crewvo's model key, and tool calls on Crewvo's
 *   Composio key. BYOK model calls and calls on a workspace's own Composio key send no events.
 * - 1 AI credit = $0.001. Credits for a managed model call = provider cost (USD) × 1.2 × 1000.
 * - Agency client workspaces count against their agency's allowance and bill to it.
 */
export const CREDIT_USD = 0.001;
export const MARKUP = 1.2;

export function creditsForCostMicros(micros: number) {
  return (micros / 1_000_000) * MARKUP * (1 / CREDIT_USD);
}

const PAID_STATUSES = new Set(["active", "trialing", "past_due"]);

/** The workspace whose plan and allowance apply (the agency, for its client workspaces). */
export async function billingWorkspace(ws: Workspace): Promise<Workspace> {
  if (!ws.parentWorkspaceId) return ws;
  const db = await getDb();
  const [parent] = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, ws.parentWorkspaceId)).limit(1);
  return parent ?? ws;
}

export function effectivePlanId(billing: Workspace): PlanId {
  if (billing.plan === "free") return "free";
  return PAID_STATUSES.has(billing.subscriptionStatus ?? "") ? (billing.plan as PlanId) : "free";
}

export function currentPeriod(billing: Workspace) {
  const now = new Date();
  if (billing.periodStart && billing.periodEnd && billing.periodEnd > now) return { start: billing.periodStart, end: billing.periodEnd };
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start, end };
}

export async function periodUsage(billing: Workspace) {
  const db = await getDb();
  const { start, end } = currentPeriod(billing);
  const [row] = await db
    .select({
      toolCalls: sql<number>`coalesce(sum(case when ${schema.usageEvents.kind} = 'tool' then ${schema.usageEvents.toolCalls} else 0 end), 0)::int`,
      credits: sql<number>`coalesce(sum(${schema.usageEvents.credits}), 0)::float`,
    })
    .from(schema.usageEvents)
    .where(and(eq(schema.usageEvents.billingWorkspaceId, billing.id), eq(schema.usageEvents.managed, true), gte(schema.usageEvents.createdAt, start)));
  return { toolCalls: Number(row?.toolCalls ?? 0), credits: Number(row?.credits ?? 0), start, end };
}

export async function billingSummary(ws: Workspace) {
  const billing = await billingWorkspace(ws);
  const planId = effectivePlanId(billing);
  const p = planInfo(planId);
  const usage = await periodUsage(billing);
  return {
    billing,
    plan: p,
    usage,
    toolCallsLeft: Math.max(0, p.toolCalls - usage.toolCalls),
    creditsLeft: Math.max(0, p.aiCredits - usage.credits),
  };
}

// ---------- managed model access ----------

function managedModelConfig() {
  const providerId = process.env.MANAGED_MODEL_PROVIDER ?? "anthropic";
  const apiKey = process.env.MANAGED_MODEL_API_KEY;
  if (!apiKey) return null;
  const info = providerInfo(providerId);
  if (!info) return null;
  const priced = info.models.filter((m) => m.input !== undefined && m.output !== undefined);
  const main = process.env.MANAGED_MODEL ?? priced[0]?.id;
  const small = process.env.MANAGED_SMALL_MODEL ?? priced.find((m) => m.small)?.id ?? main;
  if (!main) return null;
  const key = { id: "managed", provider: providerId, baseUrl: info.defaultBaseUrl ?? null } as ModelKey;
  return { providerId, apiKey, key, main, small, priced: new Set(priced.map((m) => m.id)) };
}

export function managedModelsAvailable() {
  return Boolean(managedModelConfig());
}

export type ModelAccess =
  | { mode: "byok"; key: ModelKey; apiKey: string; model: string; lm: LanguageModel; fallback: boolean }
  | { mode: "managed"; providerId: string; model: string; lm: LanguageModel; overage: boolean }
  | { mode: "blocked"; message: string };

/**
 * Decides how an agent's model call is paid for.
 * 1. The agent's own key (BYOK): never billed.
 * 2. Managed, while the period's included AI credits last (paid plans).
 * 3. Out of credits: the workspace's BYOK key if it has one; else pay-as-you-go if the owner
 *    turned it on (Polar bills the overage); else the agent pauses with a clear message.
 */
export async function resolveModelAccess(ws: Workspace, agent: Agent): Promise<ModelAccess> {
  const db = await getDb();
  if (agent.modelKeyId) {
    const [key] = await db
      .select()
      .from(schema.modelKeys)
      .where(and(eq(schema.modelKeys.id, agent.modelKeyId), eq(schema.modelKeys.workspaceId, ws.id)))
      .limit(1);
    if (key) {
      const apiKey = decryptSecret(ws.wrappedDek, key.cipher);
      return { mode: "byok", key, apiKey, model: agent.model, lm: languageModel(key, apiKey, agent.model), fallback: false };
    }
  }

  const { billing, plan, creditsLeft } = await billingSummary(ws);
  const managed = managedModelConfig();
  const fallbackKey = async () => {
    const [key] = await db.select().from(schema.modelKeys).where(eq(schema.modelKeys.workspaceId, ws.id)).limit(1);
    if (!key) return null;
    const model = providerInfo(key.provider)?.models[0]?.id ?? agent.model;
    const apiKey = decryptSecret(ws.wrappedDek, key.cipher);
    return { mode: "byok" as const, key, apiKey, model, lm: languageModel(key, apiKey, model), fallback: true };
  };

  if (plan.id === "free" || !managed) {
    return (
      (await fallbackKey()) ?? {
        mode: "blocked",
        message:
          plan.id === "free"
            ? "I need a model key before I can work. The Free plan runs on your own key: an admin can add one in Keys, or upgrade for managed AI credits."
            : "Managed AI credits are not available on this server yet. Add a model key in Keys to keep working.",
      }
    );
  }

  const model = managed.priced.has(agent.model) ? agent.model : managed.main;
  const lm = languageModel(managed.key, managed.apiKey, model);
  if (creditsLeft > 0) return { mode: "managed", providerId: managed.providerId, model, lm, overage: false };
  const byok = await fallbackKey();
  if (byok) return byok;
  if (billing.paygEnabled) return { mode: "managed", providerId: managed.providerId, model, lm, overage: true };
  return {
    mode: "blocked",
    message: `This workspace is out of AI credits for this period. An owner can turn on pay-as-you-go in Billing, or add a model key in Keys, and I will pick up from here.`,
  };
}

/** Small model for memory folding: the workspace's own keys first, then managed (billed) on paid plans. */
export async function managedSmallModel(ws: Workspace) {
  const managed = managedModelConfig();
  if (!managed) return null;
  const { plan, creditsLeft, billing } = await billingSummary(ws);
  if (plan.id === "free") return null;
  if (creditsLeft <= 0 && !billing.paygEnabled) return null;
  return { providerId: managed.providerId, model: managed.small, lm: languageModel(managed.key, managed.apiKey, managed.small) };
}

// ---------- managed tool calls ----------

/** Whether a Composio call is on Crewvo's managed key (billed) or the workspace's own key (not billed). */
export function toolCallsAreManaged(ws: Workspace) {
  return composioKeySource(ws) === "managed";
}

/** Free workspaces stop at their 500 managed tool calls; paid plans continue and Polar bills overage. */
export async function checkManagedToolCall(ws: Workspace): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!toolCallsAreManaged(ws)) return { ok: true };
  const { plan, toolCallsLeft } = await billingSummary(ws);
  if (plan.id === "free" && toolCallsLeft <= 0) {
    return {
      ok: false,
      message: `The Free plan's ${plan.toolCalls.toLocaleString("en")} managed tool calls for this period are used up. Add your own Composio key in Keys for unlimited calls, or upgrade.`,
    };
  }
  return { ok: true };
}

// ---------- recording ----------

export async function recordModelUsage(input: {
  ws: Workspace;
  agentId: string | null;
  access: { mode: "byok"; key: ModelKey; model: string } | { mode: "managed"; providerId: string; model: string };
  inputTokens: number;
  outputTokens: number;
  kind?: "model" | "fold";
}) {
  const db = await getDb();
  const billing = await billingWorkspace(input.ws);
  const providerId = input.access.mode === "byok" ? input.access.key.provider : input.access.providerId;
  const micros = costMicros(providerId, input.access.model, input.inputTokens, input.outputTokens);
  const managed = input.access.mode === "managed";
  await db.insert(schema.usageEvents).values({
    id: newId("use"),
    workspaceId: input.ws.id,
    agentId: input.agentId,
    modelKeyId: input.access.mode === "byok" ? input.access.key.id : null,
    kind: input.kind ?? "model",
    model: input.access.model,
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
    costMicros: micros,
    managed,
    credits: managed ? creditsForCostMicros(micros) : 0,
    billingWorkspaceId: billing.id,
  });
  if (managed) void flushPolarEvents().catch((e) => console.error("[billing] flush", e));
}

export async function recordToolCall(ws: Workspace, agentId: string | null, tool: string) {
  const db = await getDb();
  const billing = await billingWorkspace(ws);
  const managed = toolCallsAreManaged(ws);
  await db.insert(schema.usageEvents).values({
    id: newId("use"),
    workspaceId: ws.id,
    agentId,
    kind: "tool",
    model: tool,
    toolCalls: 1,
    managed,
    billingWorkspaceId: billing.id,
  });
  if (managed) void flushPolarEvents().catch((e) => console.error("[billing] flush", e));
}

let flushing = false;

/**
 * Sends unsent managed usage to Polar for workspaces with an active Polar subscription.
 * Each event carries our usage id as `external_id`, so a retry never double-bills.
 * Runs after each managed call and on the scheduler tick, so nothing is lost if Polar is down.
 */
export async function flushPolarEvents() {
  if (flushing || !polarConfigured()) return;
  flushing = true;
  try {
    const db = await getDb();
    const rows = await db
      .select({ e: schema.usageEvents, status: schema.workspaces.subscriptionStatus })
      .from(schema.usageEvents)
      .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.usageEvents.billingWorkspaceId))
      .where(
        and(
          eq(schema.usageEvents.managed, true),
          eq(schema.usageEvents.polarEventSent, false),
          isNotNull(schema.workspaces.polarCustomerId),
          inArray(schema.usageEvents.kind, ["model", "fold", "tool"]),
        ),
      )
      .limit(500);
    const billable = rows.filter((r) => PAID_STATUSES.has(r.status ?? ""));
    if (!billable.length) return;
    const events = billable.map(({ e }): PolarUsageEvent =>
      e.kind === "tool"
        ? {
            name: "tool_call",
            external_customer_id: e.billingWorkspaceId!,
            external_id: e.id,
            timestamp: e.createdAt.toISOString(),
            metadata: { tool: (e.model ?? "").slice(0, 120), workspace_id: e.workspaceId, agent_id: e.agentId ?? "" },
          }
        : {
            name: "ai_usage",
            external_customer_id: e.billingWorkspaceId!,
            external_id: e.id,
            timestamp: e.createdAt.toISOString(),
            metadata: {
              credits: Math.round(e.credits * 10_000) / 10_000,
              model: e.model ?? "",
              input_tokens: e.inputTokens,
              output_tokens: e.outputTokens,
              workspace_id: e.workspaceId,
              agent_id: e.agentId ?? "",
            },
          },
    );
    await ingestEvents(events);
    await db
      .update(schema.usageEvents)
      .set({ polarEventSent: true })
      .where(inArray(schema.usageEvents.id, billable.map((r) => r.e.id)));
  } finally {
    flushing = false;
  }
}
