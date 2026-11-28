import Link from "next/link";
import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";
import { ArrowRight, Check } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { plan as planInfo } from "@/lib/catalog";
import { Avatar, ButtonLink, Card, Meta, Page, compact, cx, money, timeAgo } from "@/components/ui";
import { Columns, RankedBars } from "@/components/charts";

export const metadata = { title: "Overview" };

const day = (d: Date) => d.toISOString().slice(0, 10);

export default async function Overview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, user } = await workspaceCtx(slug);
  const db = await getDb();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const d14 = new Date(now.getTime() - 13 * 86400_000);
  d14.setUTCHours(0, 0, 0, 0);
  const d7 = new Date(now.getTime() - 7 * 86400_000);
  const d14ago = new Date(now.getTime() - 14 * 86400_000);
  const ws = workspace.id;

  const agentMsgs = and(eq(schema.messages.authorType, "agent"), eq(schema.rooms.workspaceId, ws));

  const [pending, perDay, thisWeek, lastWeek, spend, tools, roomActivity, keys, conns, agentsInRooms, members, agentsList] = await Promise.all([
    db
      .select({ a: schema.approvals, agent: schema.agents.name, tone: schema.agents.tone, room: schema.rooms.name })
      .from(schema.approvals)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.approvals.agentId))
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.approvals.roomId))
      .where(and(eq(schema.approvals.workspaceId, ws), eq(schema.approvals.status, "pending")))
      .orderBy(desc(schema.approvals.createdAt))
      .limit(6),
    db
      .select({ d: sql<string>`to_char(${schema.messages.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`, n: count() })
      .from(schema.messages)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.messages.roomId))
      .where(and(agentMsgs, gte(schema.messages.createdAt, d14)))
      .groupBy(sql`1`),
    db.select({ n: count() }).from(schema.messages).innerJoin(schema.rooms, eq(schema.rooms.id, schema.messages.roomId)).where(and(agentMsgs, gte(schema.messages.createdAt, d7))),
    db
      .select({ n: count() })
      .from(schema.messages)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.messages.roomId))
      .where(and(agentMsgs, gte(schema.messages.createdAt, d14ago), sql`${schema.messages.createdAt} < ${d7}`)),
    db.select({ v: sum(schema.usageEvents.costMicros) }).from(schema.usageEvents).where(and(eq(schema.usageEvents.workspaceId, ws), gte(schema.usageEvents.createdAt, monthStart))),
    db.select({ v: sum(schema.usageEvents.toolCalls) }).from(schema.usageEvents).where(and(eq(schema.usageEvents.workspaceId, ws), gte(schema.usageEvents.createdAt, monthStart))),
    db
      .select({ id: schema.rooms.id, name: schema.rooms.name, n: count() })
      .from(schema.messages)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.messages.roomId))
      .where(and(eq(schema.rooms.workspaceId, ws), gte(schema.messages.createdAt, d7), eq(schema.rooms.visibility, "public")))
      .groupBy(schema.rooms.id, schema.rooms.name)
      .orderBy(desc(count()))
      .limit(5),
    db.select({ n: count() }).from(schema.modelKeys).where(eq(schema.modelKeys.workspaceId, ws)),
    db.select({ n: count() }).from(schema.connections).where(and(eq(schema.connections.workspaceId, ws), eq(schema.connections.status, "active"))),
    db
      .select({ n: count() })
      .from(schema.roomMembers)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.roomMembers.roomId))
      .where(and(eq(schema.rooms.workspaceId, ws), eq(schema.roomMembers.memberType, "agent"))),
    db.select({ n: count() }).from(schema.members).where(eq(schema.members.workspaceId, ws)),
    db.select().from(schema.agents).where(and(eq(schema.agents.workspaceId, ws), sql`${schema.agents.archivedAt} is null`)),
  ]);

  const byDay = new Map(perDay.map((r) => [r.d, Number(r.n)]));
  const series = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(d14.getTime() + i * 86400_000);
    return { label: d.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), value: byDay.get(day(d)) ?? 0 };
  });

  const week = Number(thisWeek[0]?.n ?? 0);
  const prevWeek = Number(lastWeek[0]?.n ?? 0);
  const toolCalls = Number(tools[0]?.v ?? 0);
  const p = planInfo(workspace.plan);
  const steps = [
    { done: Number(keys[0].n) > 0, label: "Add a model key", href: `/w/${slug}/keys` },
    { done: Number(agentsInRooms[0].n) > 0, label: "Put an agent in a room", href: `/w/${slug}/agents` },
    { done: Number(conns[0].n) > 0, label: "Connect an app like Gmail", href: `/w/${slug}/connections` },
    { done: Number(members[0].n) > 1, label: "Invite a teammate", href: `/w/${slug}/settings` },
  ];
  const left = steps.filter((s) => !s.done).length;
  const monthName = now.toLocaleDateString("en", { month: "long", timeZone: "UTC" });

  return (
    <Page>
      <div className="flex flex-col gap-1 rise">
        <p className="text-[14px] text-text-2">{workspace.name}</p>
        <h1 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em]">
          {monthName} <span className="text-muted">{now.getUTCFullYear()}</span>
        </h1>
      </div>

      {left ? (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-8">
          <div className="flex min-w-[200px] flex-col gap-1">
            <p className="font-medium">Finish setting up</p>
            <Meta>
              {steps.length - left} of {steps.length} done
            </Meta>
          </div>
          <ul className="grid flex-1 gap-2 sm:grid-cols-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className={cx("flex h-9 items-center gap-3 rounded-lg px-2 text-[14px] transition-colors hover:bg-raised", s.done && "text-muted")}>
                  <span className={cx("flex size-5 items-center justify-center rounded-full border", s.done ? "border-accent bg-accent text-on-accent" : "border-line-strong")}>
                    {s.done ? <Check className="size-3" strokeWidth={2} /> : null}
                  </span>
                  <span className={cx(s.done && "line-through decoration-line-strong")}>{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Waiting for approval" value={String(pending.length)} note={pending.length ? "drafts in rooms" : "nothing waiting"} accent={pending.length > 0} />
        <Stat
          label="Agent replies this week"
          value={week.toLocaleString("en")}
          note={prevWeek ? `${week >= prevWeek ? "+" : ""}${Math.round(((week - prevWeek) / prevWeek) * 100)}% vs last week` : "first week"}
        />
        <Stat label="Model spend this month" value={money(Number(spend[0]?.v ?? 0))} note="on your own keys, at list price" />
        <Stat label="Managed tool calls" value={compact(toolCalls)} note={`of ${compact(p.toolCalls)} on ${p.name}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-2 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">Agent replies</h2>
            <p className="text-[13px] text-muted">Messages agents posted in rooms, last 14 days</p>
          </div>
          <Columns data={series} title="Agent replies per day, last 14 days" height={260} />
        </Card>
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">Busiest rooms</h2>
            <p className="text-[13px] text-muted">Messages in the last 7 days</p>
          </div>
          {roomActivity.length ? (
            <RankedBars rows={roomActivity.map((r) => ({ label: `#${r.name}`, value: Number(r.n) }))} />
          ) : (
            <p className="text-[14px] text-text-2">Quiet so far. Post in a room and mention an agent.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Waiting for you</h2>
            <Link href={`/w/${slug}/approvals`} className="flex items-center gap-1 text-[13px] text-text-2 hover:text-text">
              All approvals <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
          {pending.length ? (
            <ul className="flex flex-col">
              {pending.map(({ a, agent, tone, room }) => (
                <li key={a.id}>
                  <Link href={`/w/${slug}/r/${a.roomId}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-raised">
                    <Avatar name={agent} kind="agent" tone={tone} size={28} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px]">{a.summary}</span>
                      <span className="text-[12px] text-muted">
                        {agent} in #{room}
                      </span>
                    </span>
                    <Meta>{timeAgo(a.createdAt)}</Meta>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-text-2">No drafts waiting. When an agent wants to send, post or delete something, it lands here first.</p>
          )}
        </Card>
        <Card className="flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Your agents</h2>
            <Meta>
              {agentsList.length}/{p.agents}
            </Meta>
          </div>
          <ul className="flex flex-col gap-1">
            {agentsList.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link href={`/w/${slug}/agents/${a.id}`} className="-mx-2 flex h-11 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-raised">
                  <Avatar name={a.name} kind="agent" tone={a.tone} size={28} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[14px] leading-5">{a.name}</span>
                    <span className="truncate text-[12px] leading-4 text-muted">{a.role}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!agentsList.length ? <ButtonLink href={`/w/${slug}/agents`}>Hire an agent</ButtonLink> : null}
        </Card>
      </div>
      <p className="sr-only">Signed in as {user.name}</p>
    </Page>
  );
}

function Stat({ label, value, note, accent }: { label: string; value: string; note: string; accent?: boolean }) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <p className="text-[13px] text-text-2">{label}</p>
      <p className={cx("text-[30px] leading-none font-medium tabular tracking-[-0.01em]", accent && "text-accent-ink")}>{value}</p>
      <p className="font-mono text-[12px] text-muted">{note}</p>
    </Card>
  );
}
