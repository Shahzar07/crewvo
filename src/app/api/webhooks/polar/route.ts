import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { verifyWebhook } from "@/lib/polar";
import { applySubscription, type PolarSubscription } from "@/lib/billing-sync";

export const dynamic = "force-dynamic";

/**
 * Polar webhooks. The signature is checked against the raw body before anything is read.
 * Subscription events set the workspace's plan, status and billing period; customer events
 * record the Polar customer id. Every handler is idempotent, so retries are safe.
 */
export async function POST(req: Request) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 403 });

  const event = JSON.parse(raw) as { type: string; data: Record<string, unknown> };
  try {
    if (event.type.startsWith("subscription.")) {
      await applySubscription(event.data as unknown as PolarSubscription, event.type);
    } else if (event.type === "customer.created" || event.type === "customer.updated" || event.type === "customer.state_changed") {
      const c = event.data as { id?: string; external_id?: string | null };
      if (c.id && c.external_id) {
        const db = await getDb();
        await db.update(schema.workspaces).set({ polarCustomerId: c.id }).where(eq(schema.workspaces.id, c.external_id));
      }
    }
  } catch (err) {
    console.error("[polar webhook]", event.type, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true }, { status: 202 });
}
