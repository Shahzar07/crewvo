import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { Stamp } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { Avatar, Card, Empty, Meta, Page, PageHeader, Section, StatusDot, timeAgo } from "@/components/ui";
import { DraftCard } from "@/components/room/draft-card";
import { actionTitle } from "@/lib/approval-text";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const [pending, history] = await Promise.all([
    db
      .select({ a: schema.approvals, agent: schema.agents.name, tone: schema.agents.tone, room: schema.rooms.name })
      .from(schema.approvals)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.approvals.agentId))
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.approvals.roomId))
      .where(and(eq(schema.approvals.workspaceId, workspace.id), eq(schema.approvals.status, "pending")))
      .orderBy(desc(schema.approvals.createdAt)),
    db
      .select({ a: schema.approvals, agent: schema.agents.name, tone: schema.agents.tone, room: schema.rooms.name, decider: schema.users.name })
      .from(schema.approvals)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.approvals.agentId))
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.approvals.roomId))
      .leftJoin(schema.users, eq(schema.users.id, schema.approvals.decidedBy))
      .where(and(eq(schema.approvals.workspaceId, workspace.id), ne(schema.approvals.status, "pending")))
      .orderBy(desc(schema.approvals.decidedAt))
      .limit(30),
  ]);

  return (
    <Page>
      <PageHeader
        title="Approvals"
        description="Agents never send, post or delete on their own. Each outbound action waits here, and in its room, until someone approves it."
      />
      {pending.length ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {pending.map(({ a, agent, tone, room }) => (
            <div key={a.id} className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[13px] text-text-2">
                <Avatar name={agent} kind="agent" tone={tone} size={20} />
                <span>{agent}</span>
                <span className="text-muted">in</span>
                <Link href={`/w/${slug}/r/${a.roomId}`} className="hover:text-text">
                  #{room}
                </Link>
                <Meta className="ml-auto">{timeAgo(a.createdAt)}</Meta>
              </div>
              <DraftCard
                workspaceId={workspace.id}
                agentName={agent}
                agentTone={tone}
                fallbackBody=""
                approval={{ id: a.id, status: a.status, summary: a.summary, tool: a.tool, args: a.args, decidedAt: null }}
              />
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={<Stamp className="size-5" strokeWidth={1.5} />} title="Nothing waiting" body="When an agent drafts an email, a post or a change, it shows up here and in the room it came from." />
      )}

      {history.length ? (
        <Section title="Decided">
          <Card className="divide-y divide-[color:var(--line)]">
            {history.map(({ a, agent, tone, room, decider }) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={agent} kind="agent" tone={tone} size={24} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px]">{actionTitle(a.tool, a.args)}</span>
                  <span className="text-[12px] text-muted">
                    #{room} · {decider ? `${a.status === "approved" ? "approved" : a.status === "rejected" ? "discarded" : "tried"} by ${decider}` : a.status}
                  </span>
                </div>
                <span className="flex items-center gap-2 text-[13px] text-text-2">
                  <StatusDot tone={a.status === "approved" ? "positive" : a.status === "failed" ? "negative" : "muted"} />
                  {a.status === "approved" ? "Sent" : a.status === "rejected" ? "Discarded" : "Failed"}
                </span>
                <Meta className="hidden w-20 text-right sm:block">{a.decidedAt ? timeAgo(a.decidedAt) : ""}</Meta>
              </div>
            ))}
          </Card>
        </Section>
      ) : null}
    </Page>
  );
}
