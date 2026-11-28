import "server-only";
import { and, eq, isNull, lte } from "drizzle-orm";
import { getDb, schema } from "./db";
import { newId } from "./ids";
import { runAgent } from "./runtime";
import type { Workflow } from "./db/schema";

export const SCHEDULES = [
  { id: "manual", label: "Only when run by hand" },
  { id: "hourly", label: "Every hour" },
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays" },
  { id: "weekly", label: "Every Monday" },
] as const;

export function nextRun(schedule: string, hourUtc: number, from = new Date()): Date | null {
  if (schedule === "manual") return null;
  const d = new Date(from);
  if (schedule === "hourly") {
    d.setUTCMinutes(0, 0, 0);
    d.setUTCHours(d.getUTCHours() + 1);
    return d;
  }
  d.setUTCHours(hourUtc, 0, 0, 0);
  if (d <= from) d.setUTCDate(d.getUTCDate() + 1);
  if (schedule === "weekdays") while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  if (schedule === "weekly") while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

export async function runWorkflow(workflow: Workflow, trigger: "schedule" | "manual") {
  const db = await getDb();
  const runId = newId("run");
  await db.insert(schema.workflowRuns).values({ id: runId, workflowId: workflow.id, trigger });
  const now = new Date();
  await db
    .update(schema.workflows)
    .set({ lastRunAt: now, nextRunAt: workflow.enabled ? nextRun(workflow.schedule, workflow.hour, now) : null })
    .where(eq(schema.workflows.id, workflow.id));

  const [ws] = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, workflow.workspaceId)).limit(1);
  const [agent] = await db.select().from(schema.agents).where(eq(schema.agents.id, workflow.agentId)).limit(1);
  const [room] = await db.select().from(schema.rooms).where(eq(schema.rooms.id, workflow.roomId)).limit(1);
  if (!ws || !agent || !room || agent.archivedAt) {
    await db
      .update(schema.workflowRuns)
      .set({ status: "failed", error: "The agent or room no longer exists", finishedAt: new Date() })
      .where(eq(schema.workflowRuns.id, runId));
    return;
  }
  const res = await runAgent({
    workspace: ws,
    agent,
    room,
    actingUserId: workflow.createdBy,
    instruction: workflow.prompt,
    workflowRunId: runId,
  });
  await db
    .update(schema.workflowRuns)
    .set({
      status: res.ok ? "succeeded" : "failed",
      output: res.ok ? res.text.slice(0, 4000) : null,
      error: res.ok ? null : res.text.slice(0, 1000),
      finishedAt: new Date(),
    })
    .where(eq(schema.workflowRuns.id, runId));
}

async function tick() {
  // Retry any managed usage that has not reached Polar yet (each event is deduplicated by its id).
  void import("./billing").then((b) => b.flushPolarEvents()).catch((e) => console.error("[billing] tick flush", e));
  const db = await getDb();
  const due = await db
    .select()
    .from(schema.workflows)
    .where(and(eq(schema.workflows.enabled, true), lte(schema.workflows.nextRunAt, new Date())));
  for (const wf of due) {
    void runWorkflow(wf, "schedule").catch((err) => console.error("[workflows]", err));
  }
  // Repair rows that are enabled but have no next run (e.g. after a schedule change).
  const missing = await db
    .select()
    .from(schema.workflows)
    .where(and(eq(schema.workflows.enabled, true), isNull(schema.workflows.nextRunAt)));
  for (const wf of missing) {
    const next = nextRun(wf.schedule, wf.hour);
    if (next) await db.update(schema.workflows).set({ nextRunAt: next }).where(eq(schema.workflows.id, wf.id));
  }
}

const g = globalThis as unknown as { __crewvoScheduler?: NodeJS.Timeout };

export function startScheduler() {
  if (g.__crewvoScheduler || process.env.CREWVO_DISABLE_SCHEDULER) return;
  g.__crewvoScheduler = setInterval(() => void tick().catch((e) => console.error("[workflows] tick", e)), 60_000);
}
