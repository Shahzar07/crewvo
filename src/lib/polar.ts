import "server-only";
import crypto from "node:crypto";

/**
 * Minimal Polar client. Sandbox by default; set POLAR_SERVER=production to go live.
 * The workspace id is always the Polar external customer id.
 */
const API =
  process.env.POLAR_API_URL ?? (process.env.POLAR_SERVER === "production" ? "https://api.polar.sh" : "https://sandbox-api.polar.sh");
const VERSION = "2026-10";

export function polarConfigured() {
  return Boolean(process.env.POLAR_ACCESS_TOKEN);
}

async function call<T>(method: "GET" | "POST" | "PATCH", path: string, body?: unknown, query?: Record<string, string>): Promise<T> {
  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!token) throw new Error("Billing is not configured: set POLAR_ACCESS_TOKEN");
  const url = new URL(path, API);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "polar-version": VERSION,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Polar ${method} ${path} failed with ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

type Product = { id: string; name: string; metadata: Record<string, string>; is_archived: boolean };

let productCache: { at: number; byPlan: Map<string, Product> } | null = null;

/** Products are matched by their `metadata.plan` (free, starter, team, agency), as set up in Polar. */
export async function productForPlan(planId: string) {
  if (!productCache || Date.now() - productCache.at > 10 * 60_000) {
    const res = await call<{ items: Product[] }>("GET", "/v1/products/", undefined, { limit: "100", is_archived: "false" });
    productCache = { at: Date.now(), byPlan: new Map(res.items.map((p) => [p.metadata?.plan ?? "", p])) };
  }
  return productCache.byPlan.get(planId) ?? null;
}

export async function planForProductId(productId: string) {
  for (const id of ["starter", "team", "agency", "free"]) {
    const p = await productForPlan(id);
    if (p?.id === productId) return id;
  }
  return null;
}

export async function createCheckout(input: {
  productId: string;
  workspaceId: string;
  email: string;
  name?: string;
  successUrl: string;
  returnUrl: string;
}) {
  return call<{ id: string; url: string }>("POST", "/v1/checkouts/", {
    products: [input.productId],
    external_customer_id: input.workspaceId,
    customer_email: input.email,
    customer_name: input.name,
    success_url: input.successUrl,
    return_url: input.returnUrl,
    metadata: { workspace_id: input.workspaceId },
  });
}

export async function createPortalSession(workspaceId: string, returnUrl: string) {
  return call<{ customer_portal_url: string }>("POST", "/v1/customer-sessions/", {
    external_customer_id: workspaceId,
    return_url: returnUrl,
  });
}

export type PolarUsageEvent = {
  name: "tool_call" | "ai_usage";
  external_customer_id: string;
  external_id: string; // our usage event id, so retries never double-bill
  timestamp: string;
  metadata: Record<string, string | number | boolean>;
};

export async function ingestEvents(events: PolarUsageEvent[]) {
  if (!events.length) return { inserted: 0, duplicates: 0 };
  return call<{ inserted: number; duplicates?: number }>("POST", "/v1/events/ingest", { events });
}

/**
 * Verifies a Polar webhook (Standard Webhooks). Accepts both key schemes Polar uses:
 * the spec's base64 key after `whsec_`, and the original UTF-8 bytes of the full secret.
 */
export function verifyWebhook(rawBody: string, headers: Headers, secret: string) {
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigHeader = headers.get("webhook-signature");
  if (!id || !ts || !sigHeader) return false;
  const age = Math.abs(Date.now() / 1000 - Number(ts));
  if (!Number.isFinite(age) || age > 5 * 60) return false;

  const signed = `${id}.${ts}.${rawBody}`;
  const keys: Buffer[] = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) keys.unshift(Buffer.from(secret.slice(6), "base64"));
  const given = sigHeader
    .split(" ")
    .map((s) => s.split(",")[1])
    .filter(Boolean)
    .map((s) => Buffer.from(s, "base64"));

  for (const key of keys) {
    const expected = crypto.createHmac("sha256", key).update(signed).digest();
    if (given.some((g) => g.length === expected.length && crypto.timingSafeEqual(g, expected))) return true;
  }
  return false;
}
