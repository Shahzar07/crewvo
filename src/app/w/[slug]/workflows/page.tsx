import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { Workflow as WorkflowIcon } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { visibleRooms, workspaceCtx } from "@/lib/workspace";
import { SCHEDULES } from "@/lib/workflows";
import { Avatar, Card, Empty, Field, Input, Meta, Page, PageHeader, Section, Select, StatusDot, Textarea, timeAgo } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { WorkflowControls } from "./client";
import { createWorkflow } from "../../actions";

export const metadata = { title: "Workflows" };

export default async function WorkflowsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, user } = await workspaceCtx(slug);
  const db = await getDb();
  const [workflows, agents, rooms] = await Promise.all([
    db
      .select({ w: schema.workflows, agent: schema.agents.name, tone: schema.agents.tone, room: schema.rooms.name })
      .from(schema.workflows)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.workflows.agentId))
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.workflows.roomId))
      .where(eq(schema.workflows.workspaceId, workspace.id))
      .orderBy(desc(schema.workflows.createdAt)),
    db.select().from(schema.agents).where(and(eq(schema.agents.workspaceId, workspace.id), isNull(schema.agents.archivedAt))),
    visibleRooms(workspace.id, user.id),
  ]);
  const ids = workflows.map((w) => w.w.id);
  const runs = ids.length
    ? await db.select().from(schema.workflowRuns).where(inArray(schema.workflowRuns.workflowId, ids)).orderBy(desc(schema.workflowRuns.startedAt)).limit(200)
    : [];
  const runsBy = new Map<string, typeof runs>();
  for (const r of runs) runsBy.set(r.workflowId, [...(runsBy.get(r.workflowId) ?? []), r]);
  const scheduleLabel = (s: string) => SCHEDULES.find((x) => x.id === s)?.label ?? s;

  return (
    <Page>
      <PageHeader title="Workflows" description="Give an agent a standing task: run it by hand or on a schedule. It works in a room, so everyone sees the result, and anything outbound still waits for approval." />

      {workflows.length ? (
        <div className="flex flex-col gap-3">
          {workflows.map(({ w, agent, tone, room }) => {
            const history = runsBy.get(w.id) ?? [];
            return (
              <Card key={w.id} className="flex flex-col gap-4 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar name={agent} kind="agent" tone={tone} size={32} />
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="font-medium">{w.name}</span>
                      <span className="text-[13px] text-text-2">
                        {agent} in #{room} · {scheduleLabel(w.schedule)}
                        {w.schedule === "daily" || w.schedule === "weekdays" || w.schedule === "weekly" ? ` at ${String(w.hour).padStart(2, "0")}:00 UTC` : ""}
                      </span>
                      <p className="line-clamp-2 text-[13px] text-muted">{w.prompt}</p>
                    </div>
                  </div>
                  <WorkflowControls workspaceId={workspace.id} id={w.id} enabled={w.enabled} manual={w.schedule === "manual"} />
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3">
                  <Meta>{w.lastRunAt ? `Last run ${timeAgo(w.lastRunAt)}` : "Never run"}</Meta>
                  {w.enabled && w.nextRunAt ? <Meta>Next {w.nextRunAt.toLocaleString("en", { weekday: "short", hour: "numeric", minute: "2-digit" })}</Meta> : null}
                  {history.length ? (
                    <span className="flex items-center gap-1.5" aria-label="Recent runs">
                      {history
                        .slice(0, 12)
                        .reverse()
                        .map((r) => (
                          <span key={r.id} title={`${r.status} · ${timeAgo(r.startedAt)}${r.error ? ` · ${r.error}` : ""}`}>
                            <StatusDot tone={r.status === "succeeded" ? "positive" : r.status === "failed" ? "negative" : "warning"} />
                          </span>
                        ))}
                    </span>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Empty icon={<WorkflowIcon className="size-5" strokeWidth={1.5} />} title="No workflows yet" body="A morning briefing, an inbox sweep at 5pm, a weekly invoice check. Set one up below." />
      )}

      <Section title="New workflow">
        <Card className="p-5">
          {agents.length && rooms.length ? (
            <ActionForm action={createWorkflow} className="flex flex-col gap-4" resetOnOk>
              <input type="hidden" name="workspaceId" value={workspace.id} />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Name" htmlFor="wf-name">
                  <Input id="wf-name" name="name" placeholder="Morning briefing" required />
                </Field>
                <Field label="Agent" htmlFor="wf-agent">
                  <Select id="wf-agent" name="agentId">
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}, {a.role}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Room" htmlFor="wf-room">
                  <Select id="wf-room" name="roomId">
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        #{r.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Task" htmlFor="wf-prompt">
                <Textarea id="wf-prompt" name="prompt" rows={3} placeholder="Post today's meetings, the emails that need a reply, and any approvals waiting." required />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="When" htmlFor="wf-schedule" hint={workspace.plan === "free" ? "Schedules start on Starter" : undefined}>
                  <Select id="wf-schedule" name="schedule" defaultValue="manual">
                    {SCHEDULES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Hour (UTC)" htmlFor="wf-hour" hint="For daily and weekly schedules">
                  <Input id="wf-hour" name="hour" type="number" min={0} max={23} defaultValue={4} />
                </Field>
              </div>
              <div>
                <Submit>Save workflow</Submit>
              </div>
            </ActionForm>
          ) : (
            <p className="text-[14px] text-text-2">You need at least one agent and one room first.</p>
          )}
        </Card>
      </Section>
    </Page>
  );
}
