import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { planForProductId } from "./polar";
import { audit } from "./workspace";

/** The parts of a Polar subscription payload we rely on. */
export type PolarSubscription = {
  id: string;
  status: string; // incomplete | trialing | active | past_due | canceled | unpaid | revoked
  customer_id?: string;
  customer?: { id?: string; external_id?: string | null } | null;
  product_id?: string;
  product?: { id?: string; metadata?: Record<string, string> } | null;
  metadata?: Record<string, string> | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean;
  ended_at?: string | null;
};

/** Applies a subscription to its workspace (matched by the Polar external customer id). Idempotent. */
export async function applySubscription(sub: PolarSubscription, source: string) {
  const workspaceId = sub.customer?.external_id ?? sub.metadata?.workspace_id;
  if (!workspaceId) return null;
  const db = await getDb();
  const [ws] = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1);
  if (!ws) return null;

  const planFromProduct = sub.product?.metadata?.plan ?? (sub.product_id ? await planForProductId(sub.product_id) : null);
  const ended = sub.status === "revoked" || (sub.status === "canceled" && Boolean(sub.ended_at));
  const plan = ended ? "free" : (planFromProduct ?? ws.plan);

  await db
    .update(schema.workspaces)
    .set({
      plan,
      polarCustomerId: sub.customer?.id ?? sub.customer_id ?? ws.polarCustomerId,
      subscriptionId: ended ? null : sub.id,
      subscriptionStatus: ended ? "revoked" : sub.status,
      periodStart: sub.current_period_start ? new Date(sub.current_period_start) : null,
      periodEnd: sub.current_period_end ? new Date(sub.current_period_end) : null,
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
    })
    .where(eq(schema.workspaces.id, ws.id));

  if (plan !== ws.plan || (ended ? "revoked" : sub.status) !== ws.subscriptionStatus) {
    await audit(ws.id, "system", null, "billing.subscription", sub.id, { plan, status: sub.status, source });
  }
  return { workspaceId: ws.id, plan };
}

/** Pulls the workspace's current subscription straight from Polar (after checkout, or on demand). */
export async function syncFromPolar(workspaceId: string) {
  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!token) return null;
  const api = process.env.POLAR_API_URL ?? (process.env.POLAR_SERVER === "production" ? "https://api.polar.sh" : "https://sandbox-api.polar.sh");
  const url = new URL("/v1/subscriptions/", api);
  url.searchParams.set("external_customer_id", workspaceId);
  url.searchParams.set("limit", "10");
  url.searchParams.set("sorting", "-started_at");
  const res = await fetch(url, { headers: { authorization: `Bearer ${token}`, "polar-version": "2026-10" }, cache: "no-store" });
  if (!res.ok) return null;
  const { items } = (await res.json()) as { items: PolarSubscription[] };
  const live = items.find((s) => ["active", "trialing", "past_due"].includes(s.status)) ?? items[0];
  return live ? applySubscription(live, "sync") : null;
}
