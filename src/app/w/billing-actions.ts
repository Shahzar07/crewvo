"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { newId } from "@/lib/ids";
import { newWrappedDek } from "@/lib/vault";
import { audit, isAdmin, workspaceCtxById } from "@/lib/workspace";
import { createCheckout, createPortalSession, productForPlan } from "@/lib/polar";
import { billingWorkspace, effectivePlanId } from "@/lib/billing";
import { syncFromPolar } from "@/lib/billing-sync";
import { uniqueSlug } from "@/lib/setup";
import { plan as planInfo } from "@/lib/catalog";
import type { FormState } from "@/components/forms";

const appUrl = () => process.env.APP_URL ?? "http://localhost:3000";

async function owner(workspaceId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  if (!isAdmin(ctx)) throw new Error("Only owners and admins can change billing");
  if (ctx.workspace.parentWorkspaceId) throw new Error("This client workspace is billed through its agency");
  return ctx;
}

/** Starts a Polar checkout for a paid plan. Existing subscribers change plans in the customer portal. */
export async function startCheckout(workspaceId: string, planId: "starter" | "team" | "agency") {
  const ctx = await owner(workspaceId);
  const ws = ctx.workspace;
  if (ws.subscriptionId && effectivePlanId(ws) !== "free") {
    const portal = await createPortalSession(ws.id, `${appUrl()}/w/${ws.slug}/billing`);
    redirect(portal.customer_portal_url);
  }
  const product = await productForPlan(planId);
  if (!product) throw new Error(`No Polar product is set up for the ${planId} plan`);
  const checkout = await createCheckout({
    productId: product.id,
    workspaceId: ws.id,
    email: ctx.user.email,
    name: ctx.user.name,
    successUrl: `${appUrl()}/w/${ws.slug}/billing?checkout_id={CHECKOUT_ID}`,
    returnUrl: `${appUrl()}/w/${ws.slug}/billing`,
  });
  await audit(ws.id, "user", ctx.user.id, "billing.checkout_started", planId);
  redirect(checkout.url);
}

export async function openPortal(workspaceId: string) {
  const ctx = await owner(workspaceId);
  const portal = await createPortalSession(ctx.workspace.id, `${appUrl()}/w/${ctx.workspace.slug}/billing`);
  redirect(portal.customer_portal_url);
}

export async function refreshSubscription(workspaceId: string) {
  const ctx = await workspaceCtxById(workspaceId);
  await syncFromPolar(ctx.workspace.parentWorkspaceId ?? ctx.workspace.id);
  revalidatePath(`/w/${ctx.workspace.slug}`, "layout");
}

/** Owner's choice: when included AI credits run out, keep agents working and let Polar bill the overage. */
export async function setPayAsYouGo(workspaceId: string, enabled: boolean) {
  const ctx = await owner(workspaceId);
  if (ctx.role !== "owner") throw new Error("Only the workspace owner can turn pay-as-you-go on or off");
  const db = await getDb();
  await db.update(schema.workspaces).set({ paygEnabled: enabled }).where(eq(schema.workspaces.id, workspaceId));
  await audit(workspaceId, "user", ctx.user.id, enabled ? "billing.payg_on" : "billing.payg_off");
  revalidatePath(`/w/${ctx.workspace.slug}/billing`);
}

/** Agency plan: create a client workspace that shares and bills to this one. */
export async function createClientWorkspace(_: FormState, data: FormData): Promise<FormState> {
  const workspaceId = String(data.get("workspaceId") ?? "");
  const name = String(data.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: "Name the client workspace" };
  const ctx = await owner(workspaceId);
  const billing = await billingWorkspace(ctx.workspace);
  const p = planInfo(effectivePlanId(billing));
  if (!p.clientWorkspaces) return { error: "Client workspaces come with the Agency plan" };
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(schema.workspaces).where(eq(schema.workspaces.parentWorkspaceId, billing.id));
  if (Number(n) >= p.clientWorkspaces) return { error: `The Agency plan includes ${p.clientWorkspaces} client workspaces` };

  const [child] = await db
    .insert(schema.workspaces)
    .values({ id: newId("ws"), name, slug: await uniqueSlug(name), wrappedDek: newWrappedDek(), plan: billing.plan, parentWorkspaceId: billing.id })
    .returning();
  await db.insert(schema.members).values({ workspaceId: child.id, userId: ctx.user.id, role: "owner" });
  const [general] = await db
    .insert(schema.rooms)
    .values({ id: newId("room"), workspaceId: child.id, name: "general", topic: `Work for ${name}`, createdBy: ctx.user.id })
    .returning();
  await db.insert(schema.roomMembers).values({ roomId: general.id, memberType: "user", memberId: ctx.user.id });
  await audit(billing.id, "user", ctx.user.id, "billing.client_workspace_created", child.id, { name });
  revalidatePath(`/w/${ctx.workspace.slug}/billing`);
  return { ok: `Created ${name}` };
}
