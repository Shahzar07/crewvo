import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, gte, sum } from "drizzle-orm";
import { Hash } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { Avatar, Card, Meta, Page, compact, money } from "@/components/ui";
import { Submit } from "@/components/forms";
import { AgentForm } from "@/components/agent-form";
import { archiveAgent, updateAgent } from "../../../actions";

export default async function AgentPage({ params }: { params: Promise<{ slug: string; agentId: string }> }) {
  const { slug, agentId } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const [agent] = await db
    .select()
    .from(schema.agents)
    .where(and(eq(schema.agents.id, agentId), eq(schema.agents.workspaceId, workspace.id)))
    .limit(1);
  if (!agent || agent.archivedAt) notFound();

  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const [keys, rooms, usage, approvals] = await Promise.all([
    db
      .select({ id: schema.modelKeys.id, label: schema.modelKeys.label, provider: schema.modelKeys.provider, last4: schema.modelKeys.last4 })
      .from(schema.modelKeys)
      .where(eq(schema.modelKeys.workspaceId, workspace.id)),
    db
      .select({ id: schema.rooms.id, name: schema.rooms.name })
      .from(schema.roomMembers)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.roomMembers.roomId))
      .where(and(eq(schema.roomMembers.memberType, "agent"), eq(schema.roomMembers.memberId, agent.id))),
    db
      .select({ cost: sum(schema.usageEvents.costMicros), input: sum(schema.usageEvents.inputTokens), output: sum(schema.usageEvents.outputTokens) })
      .from(schema.usageEvents)
      .where(and(eq(schema.usageEvents.agentId, agent.id), gte(schema.usageEvents.createdAt, monthStart))),
    db.select().from(schema.approvals).where(eq(schema.approvals.agentId, agent.id)).orderBy(desc(schema.approvals.createdAt)).limit(5),
  ]);

  return (
    <Page>
      <div className="flex items-center gap-4">
        <Avatar name={agent.name} kind="agent" tone={agent.tone} size={56} />
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{agent.name}</h1>
          <p className="text-text-2">
            {agent.role} <span className="font-mono text-[12px] text-muted">@{agent.handle}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <AgentForm
          action={updateAgent}
          workspaceId={workspace.id}
          agentId={agent.id}
          keys={keys}
          submitLabel="Save changes"
          initial={{
            name: agent.name,
            role: agent.role,
            instructions: agent.instructions,
            modelKeyId: agent.modelKeyId,
            model: agent.model,
            tone: agent.tone,
            toolkits: agent.toolkits,
          }}
        />

        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-5">
            <p className="text-[13px] text-text-2">This month</p>
            <p className="text-[28px] leading-none font-medium tabular">{money(Number(usage[0]?.cost ?? 0))}</p>
            <Meta>
              {compact(Number(usage[0]?.input ?? 0))} in · {compact(Number(usage[0]?.output ?? 0))} out tokens
            </Meta>
          </Card>
          <Card className="flex flex-col gap-2 p-5">
            <p className="text-[13px] text-text-2">Rooms it knows</p>
            {rooms.length ? (
              rooms.map((r) => (
                <Link key={r.id} href={`/w/${slug}/r/${r.id}`} className="-mx-2 flex h-8 items-center gap-2 rounded-lg px-2 text-[14px] hover:bg-raised">
                  <Hash className="size-4 text-muted" strokeWidth={1.5} />
                  {r.name}
                </Link>
              ))
            ) : (
              <p className="text-[13px] text-muted">Not in any room. Add it from a room's member list.</p>
            )}
          </Card>
          {approvals.length ? (
            <Card className="flex flex-col gap-2 p-5">
              <p className="text-[13px] text-text-2">Recent drafts</p>
              {approvals.map((a) => (
                <div key={a.id} className="flex flex-col gap-0.5 py-1">
                  <span className="truncate text-[13px]">{a.summary}</span>
                  <Meta>{a.status}</Meta>
                </div>
              ))}
            </Card>
          ) : null}
          <form action={archiveAgent.bind(null, workspace.id, agent.id)} className="pt-2">
            <Submit variant="danger" size="sm">
              Archive agent
            </Submit>
            <p className="mt-2 text-[12px] text-muted">It leaves every room and its workflows stop. Its messages stay.</p>
          </form>
        </aside>
      </div>
    </Page>
  );
}
