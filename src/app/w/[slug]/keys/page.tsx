import { and, desc, eq, gte, sum } from "drizzle-orm";
import { KeyRound } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { isAdmin, workspaceCtx } from "@/lib/workspace";
import { composioKeySource } from "@/lib/integrations";
import { provider as providerInfo } from "@/lib/catalog";
import { Card, Empty, Field, Input, Meta, Page, PageHeader, Section, StatusDot, money, timeAgo } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { AddKeyForm, KeyActions } from "./client";
import { removeComposioKey, setComposioKey } from "../../actions";

export const metadata = { title: "Keys" };

export default async function KeysPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await workspaceCtx(slug);
  const { workspace } = ctx;
  const admin = isAdmin(ctx);
  const db = await getDb();
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const [keys, spend] = await Promise.all([
    db.select().from(schema.modelKeys).where(eq(schema.modelKeys.workspaceId, workspace.id)).orderBy(desc(schema.modelKeys.createdAt)),
    db
      .select({ id: schema.usageEvents.modelKeyId, v: sum(schema.usageEvents.costMicros) })
      .from(schema.usageEvents)
      .where(and(eq(schema.usageEvents.workspaceId, workspace.id), gte(schema.usageEvents.createdAt, monthStart)))
      .groupBy(schema.usageEvents.modelKeyId),
  ]);
  const spendBy = new Map(spend.map((s) => [s.id, Number(s.v ?? 0)]));
  const composio = composioKeySource(workspace);

  return (
    <Page className="max-w-[960px]">
      <PageHeader
        title="Keys"
        description="Your agents run on your own model keys, so you pay the provider directly at their price. Keys are encrypted with a key unique to this workspace and are never shown again after saving."
      />

      <Section title="Model keys">
        {keys.length ? (
          <Card className="divide-y divide-[color:var(--line)]">
            {keys.map((k) => (
              <div key={k.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{k.label}</span>
                    <span className="font-mono text-[12px] text-muted">··{k.last4}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[13px] text-text-2">
                    <StatusDot tone={k.status === "ok" ? "positive" : k.status === "failed" ? "negative" : "muted"} />
                    {k.status === "ok" ? "Working" : k.status === "failed" ? "Failed last test" : "Not tested yet"}
                    {k.lastTestedAt ? <Meta>· {timeAgo(k.lastTestedAt)}</Meta> : null}
                    <Meta>· {providerInfo(k.provider)?.name ?? k.provider}</Meta>
                  </div>
                  {k.status === "failed" && k.lastError ? <p className="truncate text-[12px] text-negative">{k.lastError}</p> : null}
                </div>
                <div className="flex flex-col items-start sm:items-end">
                  <span className="font-mono text-[14px] tabular">{money(spendBy.get(k.id) ?? 0)}</span>
                  <span className="text-[12px] text-muted">this month, at list price</span>
                </div>
                <KeyActions workspaceId={workspace.id} keyId={k.id} canDelete={admin} />
              </div>
            ))}
          </Card>
        ) : (
          <Empty icon={<KeyRound className="size-5" strokeWidth={1.5} />} title="No model key yet" body="Agents wait until they have one. Any of OpenAI, Anthropic, Gemini, Groq, OpenRouter or a local Ollama works." />
        )}
        {admin ? <AddKeyForm workspaceId={workspace.id} /> : <p className="text-[13px] text-muted">Only owners and admins can add keys.</p>}
      </Section>

      <Section
        title="Composio key"
        description="Apps connect through Composio. Bring your own key and tool calls bill to your Composio account with no limit from us; otherwise your plan's managed calls are used."
      >
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-2 text-[14px]">
            <StatusDot tone={composio ? "positive" : "muted"} />
            {composio === "own" ? (
              <span>
                Using your key <span className="font-mono text-[12px] text-muted">··{workspace.composioKeyLast4}</span>
              </span>
            ) : composio === "managed" ? (
              <span>Using Crewvo's managed pool</span>
            ) : (
              <span>Not set. Add a key to connect apps</span>
            )}
          </div>
          {admin ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <ActionForm action={setComposioKey} className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end" resetOnOk>
                <input type="hidden" name="workspaceId" value={workspace.id} />
                <div className="flex-1">
                  <Field label="Composio API key" htmlFor="composio">
                    <Input id="composio" name="secret" type="password" autoComplete="off" spellCheck={false} placeholder="ak_…" />
                  </Field>
                </div>
                <Submit variant="secondary">Save key</Submit>
              </ActionForm>
              {composio === "own" ? (
                <form action={removeComposioKey.bind(null, workspace.id)}>
                  <Submit variant="ghost">Remove</Submit>
                </form>
              ) : null}
            </div>
          ) : null}
        </Card>
      </Section>
    </Page>
  );
}
