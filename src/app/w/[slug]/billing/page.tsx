import Link from "next/link";
import { eq } from "drizzle-orm";
import { Check, CreditCard, RefreshCw } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { isAdmin, workspaceCtx } from "@/lib/workspace";
import { PLANS } from "@/lib/catalog";
import { billingSummary, managedModelsAvailable } from "@/lib/billing";
import { syncFromPolar } from "@/lib/billing-sync";
import { polarConfigured } from "@/lib/polar";
import { composioKeySource } from "@/lib/integrations";
import { ButtonLink, Card, Field, Input, Meta, Page, PageHeader, Section, StatusDot, compact, cx } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { PaygToggle } from "./client";
import { createClientWorkspace, openPortal, refreshSubscription, startCheckout } from "../../billing-actions";

export const metadata = { title: "Billing" };

const usd = (n: number) => `$${n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function BillingPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ checkout_id?: string }> }) {
  const { slug } = await params;
  const { checkout_id } = await searchParams;
  const ctx = await workspaceCtx(slug);
  const { workspace } = ctx;
  if (checkout_id) await syncFromPolar(workspace.parentWorkspaceId ?? workspace.id).catch(() => null);

  const summary = await billingSummary(workspace);
  const { billing, plan, usage } = summary;
  const admin = isAdmin(ctx);
  const isChild = Boolean(workspace.parentWorkspaceId);
  const subscribed = Boolean(billing.subscriptionId) && plan.id !== "free";
  const ownComposio = composioKeySource(workspace) === "own";

  const toolOver = Math.max(0, usage.toolCalls - plan.toolCalls);
  const creditOver = Math.max(0, usage.credits - plan.aiCredits);
  const overage = plan.metered ? toolOver * 0.0005 + creditOver * 0.001 : 0;

  const db = await getDb();
  const clients = plan.clientWorkspaces
    ? await db.select().from(schema.workspaces).where(eq(schema.workspaces.parentWorkspaceId, billing.id))
    : [];

  return (
    <Page className="max-w-[1040px]">
      <PageHeader
        title="Billing"
        description="Priced per workspace, never per seat. Only managed usage is billed: calls on your own model key or your own Composio key are always free."
        actions={
          subscribed && admin && !isChild ? (
            <form action={openPortal.bind(null, workspace.id)}>
              <Submit variant="secondary">
                <CreditCard className="size-4" strokeWidth={1.5} />
                Manage billing
              </Submit>
            </form>
          ) : null
        }
      />

      {checkout_id ? (
        <Card className="flex items-center gap-3 p-4">
          <StatusDot tone={subscribed ? "positive" : "warning"} />
          <p className="flex-1 text-[14px]">
            {subscribed ? `You're on ${plan.name}. Thank you.` : "Payment received. Your plan updates as soon as Polar confirms it."}
          </p>
          {!subscribed ? (
            <form action={refreshSubscription.bind(null, workspace.id)}>
              <Submit variant="ghost" size="sm">
                <RefreshCw className="size-4" strokeWidth={1.5} />
                Check again
              </Submit>
            </form>
          ) : null}
        </Card>
      ) : null}

      {isChild ? (
        <Card className="p-5 text-[14px] text-text-2">
          This client workspace is billed through <span className="font-medium text-text">{billing.name}</span> on the {plan.name} plan, and shares its allowance.
        </Card>
      ) : null}

      {!polarConfigured() ? (
        <Card className="p-5 text-[14px] text-text-2">
          Billing is not connected on this server yet. Set <code className="font-mono text-[13px]">POLAR_ACCESS_TOKEN</code> and{" "}
          <code className="font-mono text-[13px]">POLAR_WEBHOOK_SECRET</code> to enable upgrades.
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="flex flex-col gap-4 p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] text-text-2">Current plan</span>
            {billing.subscriptionStatus && plan.id !== "free" ? (
              <span className="flex items-center gap-2 text-[13px] text-text-2">
                <StatusDot tone={billing.subscriptionStatus === "past_due" ? "warning" : "positive"} />
                {billing.subscriptionStatus === "past_due" ? "Payment due" : "Active"}
              </span>
            ) : null}
          </div>
          <p className="flex items-baseline gap-2">
            <span className="display text-[40px] leading-none">{plan.name}</span>
            <span className="text-[14px] text-muted">${plan.price}/month</span>
          </p>
          <Meta>
            {plan.id === "free" ? "Allowance resets" : billing.cancelAtPeriodEnd ? "Ends" : "Renews"} {usage.end.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })} · period started{" "}
            {usage.start.toLocaleDateString("en", { month: "short", day: "numeric" })}
          </Meta>
          {plan.metered ? (
            <div className="mt-auto flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-[13px] text-text-2">Usage beyond the plan so far</span>
              <span className="font-mono text-[15px] tabular">{usd(overage)}</span>
            </div>
          ) : null}
        </Card>

        <Card className="flex flex-col gap-6 p-6">
          <Meter
            label="Managed tool calls"
            used={usage.toolCalls}
            included={plan.toolCalls}
            note={
              ownComposio
                ? "This workspace uses its own Composio key, so its tool calls are not counted."
                : plan.metered
                  ? "Then $0.0005 per call."
                  : "Hard limit on Free. Add your own Composio key for unlimited calls."
            }
            hard={!plan.metered}
          />
          <Meter
            label="AI credits"
            used={usage.credits}
            included={plan.aiCredits}
            unitNote="1 credit = $0.001 of model use, at provider cost + 20%"
            note={
              plan.id === "free"
                ? "Free runs on your own model key. Upgrade for managed credits."
                : !managedModelsAvailable()
                  ? "Managed models are not switched on for this server; agents use your own keys."
                  : plan.aiCredits
                    ? "Then pay-as-you-go at $0.001 per credit, if turned on below."
                    : "Pay-as-you-go at $0.001 per credit, if turned on below."
            }
          />
        </Card>
      </div>

      {plan.metered && !isChild ? (
        <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-col gap-1">
            <p className="font-medium">Pay-as-you-go AI credits</p>
            <p className="text-[14px] text-text-2">
              When included credits run out, agents use your own model key if you have one. Otherwise, with this on, they keep working and Polar bills the extra credits; with it off, they pause and say so in the room.
            </p>
          </div>
          <PaygToggle workspaceId={workspace.id} enabled={billing.paygEnabled} canEdit={ctx.role === "owner"} />
        </Card>
      ) : null}

      {!isChild ? (
        <Section title="Plans" description="Change plans at any time. Upgrades take effect immediately; Polar prorates the difference.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((p) => {
              const current = p.id === plan.id;
              return (
                <Card key={p.id} className={cx("flex flex-col gap-4 p-5", current && "ring-2 ring-[color:var(--accent)]")}>
                  <div className="flex items-baseline justify-between">
                    <span className="display-soft text-[18px]">{p.name}</span>
                    <span className="font-mono text-[13px] tabular">${p.price}/mo</span>
                  </div>
                  <ul className="flex flex-col gap-1.5 text-[13px] text-text-2">
                    <li className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent-ink" strokeWidth={2} />
                      {p.agents} agents{p.clientWorkspaces ? " per client" : ""}
                    </li>
                    <li className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent-ink" strokeWidth={2} />
                      {compact(p.toolCalls)} managed tool calls{p.metered ? "" : " (cap)"}
                    </li>
                    <li className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent-ink" strokeWidth={2} />
                      {p.id === "free" ? "Your own model keys" : p.aiCredits ? `${compact(p.aiCredits)} AI credits, then pay-as-you-go` : "Pay-as-you-go AI credits"}
                    </li>
                    {p.clientWorkspaces ? (
                      <li className="flex gap-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-accent-ink" strokeWidth={2} />
                        {p.clientWorkspaces} client workspaces
                      </li>
                    ) : null}
                  </ul>
                  <div className="mt-auto">
                    {current ? (
                      <span className="text-[13px] font-medium text-accent-ink">Current plan</span>
                    ) : p.id === "free" ? (
                      subscribed && admin ? (
                        <form action={openPortal.bind(null, workspace.id)}>
                          <Submit variant="ghost" size="sm">
                            Cancel in portal
                          </Submit>
                        </form>
                      ) : null
                    ) : admin && polarConfigured() ? (
                      <form action={startCheckout.bind(null, workspace.id, p.id as "starter" | "team" | "agency")}>
                        <Submit variant={p.id === "team" ? "primary" : "secondary"} size="sm" className="w-full">
                          {subscribed ? `Switch to ${p.name}` : `Upgrade to ${p.name}`}
                        </Submit>
                      </form>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </Section>
      ) : null}

      {plan.clientWorkspaces && !isChild ? (
        <Section title="Client workspaces" description={`${clients.length} of ${plan.clientWorkspaces}. Each has its own rooms, agents and members, and shares this plan's tool calls.`}>
          <Card className="divide-y divide-[color:var(--line)]">
            {clients.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-5 py-3">
                <span className="flex-1 text-[14px]">{c.name}</span>
                <ButtonLink href={`/w/${c.slug}`} size="sm">
                  Open
                </ButtonLink>
              </div>
            ))}
            {admin && clients.length < plan.clientWorkspaces ? (
              <div className="px-5 py-4">
                <ActionForm action={createClientWorkspace} className="flex flex-col gap-3 sm:flex-row sm:items-end" resetOnOk>
                  <input type="hidden" name="workspaceId" value={workspace.id} />
                  <div className="flex-1">
                    <Field label="New client workspace" htmlFor="client-name">
                      <Input id="client-name" name="name" placeholder="Al Masa Trading" required />
                    </Field>
                  </div>
                  <Submit variant="secondary">Create</Submit>
                </ActionForm>
              </div>
            ) : null}
          </Card>
        </Section>
      ) : null}

      <p className="text-[13px] text-muted">
        Payments are handled by Polar as merchant of record. See detailed spend in{" "}
        <Link href={`/w/${slug}/usage`} className="underline underline-offset-4">
          Usage
        </Link>
        .
      </p>
    </Page>
  );
}

function Meter({ label, used, included, note, unitNote, hard }: { label: string; used: number; included: number; note: string; unitNote?: string; hard?: boolean }) {
  const pct = included ? Math.min(100, (used / included) * 100) : used > 0 ? 100 : 0;
  const over = included > 0 && used > included;
  const fmt = (n: number) => (n < 100 && n % 1 ? n.toFixed(2) : Math.round(n).toLocaleString("en"));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-medium">{label}</span>
        <span className="font-mono text-[13px] tabular text-text-2">
          {fmt(used)} {included ? `of ${included.toLocaleString("en")}` : "used"}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-raised">
        <div
          className={cx("h-2 rounded-full transition-[width] duration-500", over ? (hard ? "bg-negative" : "bg-warning") : "bg-chart")}
          style={{ width: `${Math.max(pct, used > 0 ? 2 : 0)}%` }}
        />
      </div>
      <p className="text-[12px] text-muted">
        {note}
        {unitNote ? ` ${unitNote}.` : ""}
      </p>
    </div>
  );
}
