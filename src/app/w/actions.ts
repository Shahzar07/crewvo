"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { generateText } from "ai";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { handleFrom, newId, token } from "@/lib/ids";
import { audit, canSeeRoom, isAdmin, workspaceCtxById } from "@/lib/workspace";
import { decideApproval, postMessage, routeUserMessage, runAgent } from "@/lib/runtime";
import { addModelKey, createAgentFromTemplate, defaultModel } from "@/lib/setup";
import { languageModel } from "@/lib/models";
import { decryptSecret, encryptSecret, last4 } from "@/lib/vault";
import { PROVIDERS, TONES, plan as planInfo } from "@/lib/catalog";
import { connectionStatus, startConnection } from "@/lib/integrations";
import { nextRun, runWorkflow } from "@/lib/workflows";
import { publishWorkspace } from "@/lib/bus";
import { billingWorkspace, effectivePlanId } from "@/lib/billing";
import type { FormState } from "@/components/forms";

const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
const path = (slug: string, rest = "") => `/w/${slug}${rest}`;

async function admin(workspaceId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  if (!isAdmin(ctx)) throw new Error("Only owners and admins can do this");
  return ctx;
}

async function agentCount(workspaceId: string) {
  const db = await getDb();
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.agents)
    .where(and(eq(schema.agents.workspaceId, workspaceId), isNull(schema.agents.archivedAt)));
  return r?.n ?? 0;
}

// ---------------- rooms & messages ----------------

export async function sendMessage(workspaceId: string, roomId: string, body: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const room = await canSeeRoom(roomId, workspaceId, ctx.user.id);
  if (!room) throw new Error("Room not found");
  const text = body.trim().slice(0, 20_000);
  if (!text) return null;
  const db = await getDb();
  // Posting in a public room you have not joined joins it.
  await db
    .insert(schema.roomMembers)
    .values({ roomId, memberType: "user", memberId: ctx.user.id })
    .onConflictDoNothing();
  const msg = await postMessage({ roomId, authorType: "user", authorId: ctx.user.id, body: text });
  const answering = await routeUserMessage(ctx.workspace, room, msg, ctx.user.id);
  return { id: msg.id, answering };
}

const roomInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name the room")
    .max(40)
    .transform((s) => s.toLowerCase().replace(/\s+/g, "-")),
  topic: z.string().trim().max(200).default(""),
  visibility: z.enum(["public", "private"]),
});

export async function createRoom(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await workspaceCtxById(workspaceId);
  const parsed = roomInput.safeParse({ name: data.get("name"), topic: data.get("topic") ?? "", visibility: data.get("visibility") ?? "public" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  const agentIds = data.getAll("agents").map(String);
  const [room] = await db
    .insert(schema.rooms)
    .values({ id: newId("room"), workspaceId, ...parsed.data, createdBy: ctx.user.id })
    .returning();
  await db.insert(schema.roomMembers).values({ roomId: room.id, memberType: "user", memberId: ctx.user.id });
  if (agentIds.length) {
    const valid = await db
      .select({ id: schema.agents.id })
      .from(schema.agents)
      .where(and(eq(schema.agents.workspaceId, workspaceId), inArray(schema.agents.id, agentIds)));
    if (valid.length) await db.insert(schema.roomMembers).values(valid.map((a) => ({ roomId: room.id, memberType: "agent", memberId: a.id })));
  }
  await audit(workspaceId, "user", ctx.user.id, "room.created", room.id);
  publishWorkspace(workspaceId, { type: "rooms" });
  redirect(path(ctx.workspace.slug, `/r/${room.id}`));
}

export async function setRoomAgent(workspaceId: string, roomId: string, agentId: string, join: boolean) {
  const ctx = await workspaceCtxById(workspaceId);
  const room = await canSeeRoom(roomId, workspaceId, ctx.user.id);
  if (!room) throw new Error("Room not found");
  const db = await getDb();
  const [agent] = await db
    .select()
    .from(schema.agents)
    .where(and(eq(schema.agents.id, agentId), eq(schema.agents.workspaceId, workspaceId)))
    .limit(1);
  if (!agent) throw new Error("Agent not found");
  if (join) {
    await db.insert(schema.roomMembers).values({ roomId, memberType: "agent", memberId: agentId }).onConflictDoNothing();
    await postMessage({ roomId, authorType: "system", authorId: null, kind: "notice", body: `${ctx.user.name} added ${agent.name} to the room` });
  } else {
    await db
      .delete(schema.roomMembers)
      .where(and(eq(schema.roomMembers.roomId, roomId), eq(schema.roomMembers.memberType, "agent"), eq(schema.roomMembers.memberId, agentId)));
    await postMessage({ roomId, authorType: "system", authorId: null, kind: "notice", body: `${ctx.user.name} removed ${agent.name} from the room. ${agent.name} no longer sees new messages here` });
  }
  await audit(workspaceId, "user", ctx.user.id, join ? "room.agent_added" : "room.agent_removed", roomId, { agentId });
  revalidatePath(path(ctx.workspace.slug, `/r/${roomId}`));
}

export async function setRoomPerson(workspaceId: string, roomId: string, userId: string, join: boolean) {
  const ctx = await workspaceCtxById(workspaceId);
  const room = await canSeeRoom(roomId, workspaceId, ctx.user.id);
  if (!room) throw new Error("Room not found");
  const db = await getDb();
  const [member] = await db
    .select()
    .from(schema.members)
    .where(and(eq(schema.members.workspaceId, workspaceId), eq(schema.members.userId, userId)))
    .limit(1);
  if (!member) throw new Error("Not a member of this workspace");
  if (join) await db.insert(schema.roomMembers).values({ roomId, memberType: "user", memberId: userId }).onConflictDoNothing();
  else
    await db
      .delete(schema.roomMembers)
      .where(and(eq(schema.roomMembers.roomId, roomId), eq(schema.roomMembers.memberType, "user"), eq(schema.roomMembers.memberId, userId)));
  revalidatePath(path(ctx.workspace.slug, `/r/${roomId}`));
}

export async function updateRoom(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const roomId = str(data, "roomId");
  const ctx = await workspaceCtxById(workspaceId);
  if (!(await canSeeRoom(roomId, workspaceId, ctx.user.id))) return { error: "Room not found" };
  const parsed = roomInput.safeParse({ name: data.get("name"), topic: data.get("topic") ?? "", visibility: data.get("visibility") ?? "public" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  await db.update(schema.rooms).set(parsed.data).where(eq(schema.rooms.id, roomId));
  revalidatePath(path(ctx.workspace.slug), "layout");
  return { ok: "Saved" };
}

// ---------------- agents ----------------

const agentInput = z.object({
  name: z.string().trim().min(1, "Name the agent").max(40),
  role: z.string().trim().min(1, "Give the agent a role").max(60),
  instructions: z.string().trim().min(10, "Write a few lines of instructions").max(8000),
  modelKeyId: z.string().optional(),
  model: z.string().trim().min(1, "Pick a model").max(120),
  tone: z.enum(TONES),
  toolkits: z.array(z.string().max(60)).max(20),
});

function readAgent(data: FormData) {
  return agentInput.safeParse({
    name: data.get("name"),
    role: data.get("role"),
    instructions: data.get("instructions"),
    modelKeyId: str(data, "modelKeyId") || undefined,
    model: data.get("model"),
    tone: data.get("tone") || "sage",
    toolkits: data.getAll("toolkits").map(String),
  });
}

export async function createAgent(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await workspaceCtxById(workspaceId);
  const limit = planInfo(effectivePlanId(await billingWorkspace(ctx.workspace))).agents;
  if ((await agentCount(workspaceId)) >= limit) return { error: `Your plan holds ${limit} agents. Archive one or upgrade` };
  const parsed = readAgent(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  const taken = new Set((await db.select({ h: schema.agents.handle }).from(schema.agents).where(eq(schema.agents.workspaceId, workspaceId))).map((r) => r.h));
  let handle = handleFrom(parsed.data.name);
  for (let i = 2; taken.has(handle); i++) handle = `${handleFrom(parsed.data.name)}${i}`;
  const [agent] = await db
    .insert(schema.agents)
    .values({ id: newId("agt"), workspaceId, handle, ...parsed.data, modelKeyId: parsed.data.modelKeyId ?? null, createdBy: ctx.user.id })
    .returning();
  await audit(workspaceId, "user", ctx.user.id, "agent.created", agent.id);
  redirect(path(ctx.workspace.slug, `/agents/${agent.id}`));
}

export async function updateAgent(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const agentId = str(data, "agentId");
  const ctx = await workspaceCtxById(workspaceId);
  const parsed = readAgent(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  await db
    .update(schema.agents)
    .set({ ...parsed.data, modelKeyId: parsed.data.modelKeyId ?? null })
    .where(and(eq(schema.agents.id, agentId), eq(schema.agents.workspaceId, workspaceId)));
  await audit(workspaceId, "user", ctx.user.id, "agent.updated", agentId);
  revalidatePath(path(ctx.workspace.slug), "layout");
  return { ok: "Saved" };
}

export async function hireTemplate(workspaceId: string, templateId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const limit = planInfo(effectivePlanId(await billingWorkspace(ctx.workspace))).agents;
  if ((await agentCount(workspaceId)) >= limit) throw new Error(`Your plan holds ${limit} agents`);
  const db = await getDb();
  const [key] = await db.select().from(schema.modelKeys).where(eq(schema.modelKeys.workspaceId, workspaceId)).limit(1);
  const agent = await createAgentFromTemplate(ctx.workspace, ctx.user.id, templateId, key?.id ?? null, key?.provider ?? null);
  if (!agent) throw new Error("Unknown template");
  await audit(workspaceId, "user", ctx.user.id, "agent.created", agent.id, { templateId });
  redirect(path(ctx.workspace.slug, `/agents/${agent.id}`));
}

export async function archiveAgent(workspaceId: string, agentId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  await db
    .update(schema.agents)
    .set({ archivedAt: new Date() })
    .where(and(eq(schema.agents.id, agentId), eq(schema.agents.workspaceId, workspaceId)));
  await db.delete(schema.roomMembers).where(and(eq(schema.roomMembers.memberType, "agent"), eq(schema.roomMembers.memberId, agentId)));
  await db.update(schema.workflows).set({ enabled: false, nextRunAt: null }).where(eq(schema.workflows.agentId, agentId));
  await audit(workspaceId, "user", ctx.user.id, "agent.archived", agentId);
  redirect(path(ctx.workspace.slug, "/agents"));
}

// ---------------- keys ----------------

export async function addKey(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await admin(workspaceId);
  const provider = str(data, "provider");
  const secret = str(data, "secret");
  const info = PROVIDERS.find((p) => p.id === provider);
  if (!info) return { error: "Pick a provider" };
  if (!secret) return { error: "Paste the key" };
  const baseUrl = str(data, "baseUrl") || null;
  if (info.needsBaseUrl && !baseUrl) return { error: "Enter the server URL" };
  await addModelKey(ctx.workspace, ctx.user.id, { provider, secret, baseUrl, label: str(data, "label") || `${info.name} key` });
  await audit(workspaceId, "user", ctx.user.id, "key.added", provider);
  revalidatePath(path(ctx.workspace.slug, "/keys"));
  return { ok: "Key saved and encrypted" };
}

export async function testKey(workspaceId: string, keyId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const [key] = await db
    .select()
    .from(schema.modelKeys)
    .where(and(eq(schema.modelKeys.id, keyId), eq(schema.modelKeys.workspaceId, workspaceId)))
    .limit(1);
  if (!key) return { ok: false, error: "Key not found" };
  const small = PROVIDERS.find((p) => p.id === key.provider)?.models.find((m) => m.small) ?? PROVIDERS.find((p) => p.id === key.provider)?.models[0];
  try {
    const lm = languageModel(key, decryptSecret(ctx.workspace.wrappedDek, key.cipher), small?.id ?? defaultModel(key.provider));
    await generateText({ model: lm, prompt: "Reply with the word ok.", maxOutputTokens: 16 });
    await db.update(schema.modelKeys).set({ status: "ok", lastTestedAt: new Date(), lastError: null }).where(eq(schema.modelKeys.id, keyId));
    revalidatePath(path(ctx.workspace.slug, "/keys"));
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 300) : "Request failed";
    await db.update(schema.modelKeys).set({ status: "failed", lastTestedAt: new Date(), lastError: message }).where(eq(schema.modelKeys.id, keyId));
    revalidatePath(path(ctx.workspace.slug, "/keys"));
    return { ok: false, error: message };
  }
}

export async function deleteKey(workspaceId: string, keyId: string) {
  const ctx = await admin(workspaceId);
  const db = await getDb();
  await db.delete(schema.modelKeys).where(and(eq(schema.modelKeys.id, keyId), eq(schema.modelKeys.workspaceId, workspaceId)));
  await audit(workspaceId, "user", ctx.user.id, "key.deleted", keyId);
  revalidatePath(path(ctx.workspace.slug, "/keys"));
}

export async function setComposioKey(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await admin(workspaceId);
  const secret = str(data, "secret");
  if (!secret) return { error: "Paste your Composio API key" };
  const db = await getDb();
  await db
    .update(schema.workspaces)
    .set({ composioKeyCipher: encryptSecret(ctx.workspace.wrappedDek, secret), composioKeyLast4: last4(secret) })
    .where(eq(schema.workspaces.id, workspaceId));
  await audit(workspaceId, "user", ctx.user.id, "composio_key.set");
  revalidatePath(path(ctx.workspace.slug), "layout");
  return { ok: "Saved. Tool calls now bill to your Composio account" };
}

export async function removeComposioKey(workspaceId: string) {
  const ctx = await admin(workspaceId);
  const db = await getDb();
  await db.update(schema.workspaces).set({ composioKeyCipher: null, composioKeyLast4: null }).where(eq(schema.workspaces.id, workspaceId));
  await audit(workspaceId, "user", ctx.user.id, "composio_key.removed");
  revalidatePath(path(ctx.workspace.slug), "layout");
}

// ---------------- connections ----------------

export async function connectApp(workspaceId: string, toolkit: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const slug = toolkit.toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!slug) throw new Error("Pick an app");
  const connectionId = newId("con");
  const callback = `${process.env.APP_URL ?? "http://localhost:3000"}/api/connections/callback?c=${connectionId}`;
  const { externalId, redirectUrl } = await startConnection(ctx.workspace, ctx.user.id, slug, callback);
  const db = await getDb();
  await db.insert(schema.connections).values({
    id: connectionId,
    workspaceId,
    ownerUserId: ctx.user.id,
    toolkit: slug,
    externalId,
    status: redirectUrl ? "pending" : "active",
  });
  await audit(workspaceId, "user", ctx.user.id, "connection.started", slug);
  if (redirectUrl) redirect(redirectUrl);
  revalidatePath(path(ctx.workspace.slug, "/connections"));
}

export async function refreshConnections(workspaceId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const pending = await db
    .select()
    .from(schema.connections)
    .where(and(eq(schema.connections.workspaceId, workspaceId), eq(schema.connections.status, "pending")));
  for (const c of pending) {
    if (!c.externalId) continue;
    const status = await connectionStatus(ctx.workspace, c.externalId).catch(() => "pending" as const);
    if (status !== c.status) await db.update(schema.connections).set({ status }).where(eq(schema.connections.id, c.id));
  }
  revalidatePath(path(ctx.workspace.slug, "/connections"));
}

export async function setConnectionAccess(workspaceId: string, connectionId: string, access: "owner" | "workspace") {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const [c] = await db.select().from(schema.connections).where(and(eq(schema.connections.id, connectionId), eq(schema.connections.workspaceId, workspaceId))).limit(1);
  if (!c) throw new Error("Connection not found");
  if (c.ownerUserId !== ctx.user.id && !isAdmin(ctx)) throw new Error("Only the owner of this connection can share it");
  await db.update(schema.connections).set({ access }).where(eq(schema.connections.id, connectionId));
  await audit(workspaceId, "user", ctx.user.id, "connection.access", connectionId, { access });
  revalidatePath(path(ctx.workspace.slug, "/connections"));
}

export async function removeConnection(workspaceId: string, connectionId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const [c] = await db.select().from(schema.connections).where(and(eq(schema.connections.id, connectionId), eq(schema.connections.workspaceId, workspaceId))).limit(1);
  if (!c) return;
  if (c.ownerUserId !== ctx.user.id && !isAdmin(ctx)) throw new Error("Only the owner can remove this connection");
  await db.delete(schema.connections).where(eq(schema.connections.id, connectionId));
  await audit(workspaceId, "user", ctx.user.id, "connection.removed", connectionId);
  revalidatePath(path(ctx.workspace.slug, "/connections"));
}

// ---------------- approvals ----------------

export async function decide(workspaceId: string, approvalId: string, decision: "approve" | "reject", edits?: Record<string, unknown>) {
  const ctx = await workspaceCtxById(workspaceId);
  const res = await decideApproval(ctx.workspace, approvalId, ctx.user.id, decision, edits);
  revalidatePath(path(ctx.workspace.slug), "layout");
  return res ? { status: res.status } : null;
}

// ---------------- workflows ----------------

const workflowInput = z.object({
  name: z.string().trim().min(1, "Name the workflow").max(80),
  agentId: z.string().min(1, "Pick an agent"),
  roomId: z.string().min(1, "Pick a room"),
  prompt: z.string().trim().min(5, "Tell the agent what to do").max(4000),
  schedule: z.enum(["manual", "hourly", "daily", "weekdays", "weekly"]),
  hour: z.coerce.number().int().min(0).max(23),
});

export async function createWorkflow(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await workspaceCtxById(workspaceId);
  const parsed = workflowInput.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (effectivePlanId(await billingWorkspace(ctx.workspace)) === "free" && parsed.data.schedule !== "manual") {
    return { error: "Schedules start on the Starter plan. Save it as a manual workflow, or upgrade" };
  }
  const db = await getDb();
  const [agent] = await db.select().from(schema.agents).where(and(eq(schema.agents.id, parsed.data.agentId), eq(schema.agents.workspaceId, workspaceId))).limit(1);
  const room = await canSeeRoom(parsed.data.roomId, workspaceId, ctx.user.id);
  if (!agent || !room) return { error: "Pick an agent and a room from this workspace" };
  await db.insert(schema.roomMembers).values({ roomId: room.id, memberType: "agent", memberId: agent.id }).onConflictDoNothing();
  await db.insert(schema.workflows).values({
    id: newId("wf"),
    workspaceId,
    ...parsed.data,
    nextRunAt: nextRun(parsed.data.schedule, parsed.data.hour),
    createdBy: ctx.user.id,
  });
  await audit(workspaceId, "user", ctx.user.id, "workflow.created", parsed.data.name);
  revalidatePath(path(ctx.workspace.slug, "/workflows"));
  return { ok: "Workflow saved" };
}

export async function toggleWorkflow(workspaceId: string, workflowId: string, enabled: boolean) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const [wf] = await db.select().from(schema.workflows).where(and(eq(schema.workflows.id, workflowId), eq(schema.workflows.workspaceId, workspaceId))).limit(1);
  if (!wf) return;
  await db.update(schema.workflows).set({ enabled, nextRunAt: enabled ? nextRun(wf.schedule, wf.hour) : null }).where(eq(schema.workflows.id, workflowId));
  revalidatePath(path(ctx.workspace.slug, "/workflows"));
}

export async function runWorkflowNow(workspaceId: string, workflowId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  const [wf] = await db.select().from(schema.workflows).where(and(eq(schema.workflows.id, workflowId), eq(schema.workflows.workspaceId, workspaceId))).limit(1);
  if (!wf) return;
  void runWorkflow(wf, "manual").catch((e) => console.error("[workflows]", e));
  await new Promise((r) => setTimeout(r, 300));
  revalidatePath(path(ctx.workspace.slug, "/workflows"));
}

export async function deleteWorkflow(workspaceId: string, workflowId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const db = await getDb();
  await db.delete(schema.workflows).where(and(eq(schema.workflows.id, workflowId), eq(schema.workflows.workspaceId, workspaceId)));
  revalidatePath(path(ctx.workspace.slug, "/workflows"));
}

// ---------------- members & workspace ----------------

export async function inviteMember(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await admin(workspaceId);
  const email = str(data, "email").toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: "Enter a valid email" };
  const role = str(data, "role") === "admin" ? "admin" : "member";
  const db = await getDb();
  const t = token(24);
  await db.insert(schema.invites).values({ id: newId("inv"), workspaceId, email, role, token: t, invitedBy: ctx.user.id });
  await audit(workspaceId, "user", ctx.user.id, "member.invited", email);
  revalidatePath(path(ctx.workspace.slug, "/settings"));
  return { ok: `${process.env.APP_URL ?? ""}/invite/${t}` };
}

export async function revokeInvite(workspaceId: string, inviteId: string) {
  const ctx = await admin(workspaceId);
  const db = await getDb();
  await db.delete(schema.invites).where(and(eq(schema.invites.id, inviteId), eq(schema.invites.workspaceId, workspaceId)));
  revalidatePath(path(ctx.workspace.slug, "/settings"));
}

export async function setMemberRole(workspaceId: string, userId: string, role: "admin" | "member") {
  const ctx = await admin(workspaceId);
  const db = await getDb();
  await db
    .update(schema.members)
    .set({ role })
    .where(and(eq(schema.members.workspaceId, workspaceId), eq(schema.members.userId, userId), sql`${schema.members.role} <> 'owner'`));
  await audit(workspaceId, "user", ctx.user.id, "member.role", userId, { role });
  revalidatePath(path(ctx.workspace.slug, "/settings"));
}

export async function removeMember(workspaceId: string, userId: string) {
  const ctx = await admin(workspaceId);
  const db = await getDb();
  await db
    .delete(schema.members)
    .where(and(eq(schema.members.workspaceId, workspaceId), eq(schema.members.userId, userId), sql`${schema.members.role} <> 'owner'`));
  await db.update(schema.connections).set({ access: "owner" }).where(and(eq(schema.connections.workspaceId, workspaceId), eq(schema.connections.ownerUserId, userId)));
  await audit(workspaceId, "user", ctx.user.id, "member.removed", userId);
  revalidatePath(path(ctx.workspace.slug, "/settings"));
}

export async function renameWorkspace(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = str(data, "workspaceId");
  const ctx = await admin(workspaceId);
  const name = str(data, "name");
  if (!name) return { error: "Enter a name" };
  const db = await getDb();
  await db.update(schema.workspaces).set({ name: name.slice(0, 60) }).where(eq(schema.workspaces.id, workspaceId));
  revalidatePath(path(ctx.workspace.slug), "layout");
  return { ok: "Saved" };
}

export async function nudgeAgent(workspaceId: string, roomId: string, agentId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const room = await canSeeRoom(roomId, workspaceId, ctx.user.id);
  const db = await getDb();
  const [agent] = await db.select().from(schema.agents).where(and(eq(schema.agents.id, agentId), eq(schema.agents.workspaceId, workspaceId))).limit(1);
  if (!room || !agent) return;
  void runAgent({ workspace: ctx.workspace, agent, room, actingUserId: ctx.user.id });
}

export async function markRoomRead(workspaceId: string, roomId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  const { markRead } = await import("@/lib/room-list");
  await markRead(roomId, ctx.user.id);
}
