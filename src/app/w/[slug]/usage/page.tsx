import { and, desc, eq, gte, sql, sum } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { plan as planInfo } from "@/lib/catalog";
import { Card, Meta, Page, PageHeader, Section, compact, money, timeAgo } from "@/components/ui";
import { Columns, RankedBars } from "@/components/charts";

export const metadata = { title: "Usage" };

export default async function UsagePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const ws = workspace.id;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const d30 = new Date(now.getTime() - 29 * 86400_000);
  d30.setUTCHours(0, 0, 0, 0);
  const inMonth = and(eq(schema.usageEvents.workspaceId, ws), gte(schema.usageEvents.createdAt, monthStart));

  const [totals, daily, byAgent, byModel, audit] = await Promise.all([
    db
      .select({
        cost: sum(schema.usageEvents.costMicros),
        input: sum(schema.usageEvents.inputTokens),
        output: sum(schema.usageEvents.outputTokens),
        tools: sum(schema.usageEvents.toolCalls),
        fold: sql<string>`sum(case when ${schema.usageEvents.kind} = 'fold' then ${schema.usageEvents.costMicros} else 0 end)`,
      })
      .from(schema.usageEvents)
      .where(inMonth),
    db
      .select({ d: sql<string>`to_char(${schema.usageEvents.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`, v: sum(schema.usageEvents.costMicros) })
      .from(schema.usageEvents)
      .where(and(eq(schema.usageEvents.workspaceId, ws), gte(schema.usageEvents.createdAt, d30)))
      .groupBy(sql`1`),
    db
      .select({ name: schema.agents.name, v: sum(schema.usageEvents.costMicros), tools: sum(schema.usageEvents.toolCalls) })
      .from(schema.usageEvents)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.usageEvents.agentId))
      .where(inMonth)
      .groupBy(schema.agents.name)
      .orderBy(desc(sum(schema.usageEvents.costMicros))),
    db
      .select({ model: schema.usageEvents.model, v: sum(schema.usageEvents.costMicros), input: sum(schema.usageEvents.inputTokens), output: sum(schema.usageEvents.outputTokens) })
      .from(schema.usageEvents)
      .where(and(inMonth, sql`${schema.usageEvents.model} is not null`))
      .groupBy(schema.usageEvents.model)
      .orderBy(desc(sum(schema.usageEvents.costMicros))),
    db
      .select({ a: schema.auditLog, user: schema.users.name, agent: schema.agents.name })
      .from(schema.auditLog)
      .leftJoin(schema.users, eq(schema.users.id, schema.auditLog.actorId))
      .leftJoin(schema.agents, eq(schema.agents.id, schema.auditLog.actorId))
      .where(eq(schema.auditLog.workspaceId, ws))
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(25),
  ]);

  const t = totals[0];
  const p = planInfo(workspace.plan);
  const toolCalls = Number(t?.tools ?? 0);
  const map = new Map(daily.map((r) => [r.d, Number(r.v ?? 0)]));
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(d30.getTime() + i * 86400_000);
    return { label: d.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), value: (map.get(d.toISOString().slice(0, 10)) ?? 0) / 1_000_000 };
  });
  const pct = Math.min(100, Math.round((toolCalls / p.toolCalls) * 100));

  return (
    <Page>
      <PageHeader
        title="Usage"
        description="Model costs are worked out from each provider's list price and billed by them to your own keys. Crewvo only meters managed tool calls."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Model spend this month" value={money(Number(t?.cost ?? 0))} note="estimated at list price" />
        <Stat label="Tokens" value={compact(Number(t?.input ?? 0) + Number(t?.output ?? 0))} note={`${compact(Number(t?.input ?? 0))} in · ${compact(Number(t?.output ?? 0))} out`} />
        <Stat label="Memory folding" value={money(Number(t?.fold ?? 0))} note="small model, your key" />
        <Card className="flex flex-col gap-3 p-5">
          <p className="text-[13px] text-text-2">Managed tool calls</p>
          <p className="text-[30px] leading-none font-medium tabular">{compact(toolCalls)}</p>
          <div className="h-1 w-full rounded-full bg-raised">
            <div className="h-1 rounded-full bg-chart" style={{ width: `${pct}%` }} />
          </div>
          <Meta>
            {pct}% of {compact(p.toolCalls)} on {p.name}
          </Meta>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-2 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">Model spend per day</h2>
            <p className="text-[13px] text-muted">Last 30 days, all keys, USD</p>
          </div>
          <Columns data={series} title="Model spend per day, last 30 days" height={280} format="usd" />
        </Card>
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">By agent</h2>
            <p className="text-[13px] text-muted">This month</p>
          </div>
          {byAgent.length ? (
            <RankedBars rows={byAgent.map((a) => ({ label: a.name, value: Number(a.v ?? 0), sub: Number(a.tools ?? 0) ? `${a.tools} tool calls` : undefined }))} format="micros" />
          ) : (
            <p className="text-[14px] text-text-2">No agent work yet this month.</p>
          )}
        </Card>
      </div>

      {byModel.length ? (
        <Section title="By model">
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[14px]">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-muted">
                  <th className="px-5 py-3 font-medium">Model</th>
                  <th className="px-5 py-3 text-right font-medium">Input</th>
                  <th className="px-5 py-3 text-right font-medium">Output</th>
                  <th className="px-5 py-3 text-right font-medium">Cost</th>
                </tr>
              </thead>
              <tbody>
                {byModel.map((m) => (
                  <tr key={m.model} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-mono text-[13px]">{m.model}</td>
                    <td className="px-5 py-3 text-right font-mono text-[13px] tabular">{compact(Number(m.input ?? 0))}</td>
                    <td className="px-5 py-3 text-right font-mono text-[13px] tabular">{compact(Number(m.output ?? 0))}</td>
                    <td className="px-5 py-3 text-right font-mono text-[13px] tabular">{money(Number(m.v ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Section>
      ) : null}

      <Section title="Audit log" description="Every key, connection, approval and tool call, newest first">
        <Card className="divide-y divide-[color:var(--line)]">
          {audit.length ? (
            audit.map(({ a, user, agent }) => (
              <div key={a.id} className="flex items-center gap-4 px-5 py-3">
                <span className="w-28 shrink-0 truncate text-[13px]">{a.actorType === "system" ? "System" : (user ?? agent ?? "Removed")}</span>
                <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-text-2">
                  {a.action}
                  {a.target ? ` · ${a.target}` : ""}
                </span>
                <Meta>{timeAgo(a.createdAt)}</Meta>
              </div>
            ))
          ) : (
            <p className="px-5 py-4 text-[14px] text-text-2">Nothing logged yet.</p>
          )}
        </Card>
      </Section>
    </Page>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <p className="text-[13px] text-text-2">{label}</p>
      <p className="text-[30px] leading-none font-medium tabular">{value}</p>
      <Meta>{note}</Meta>
    </Card>
  );
}
