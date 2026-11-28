import "server-only";
import { and, asc, desc, eq, gt, inArray, lt } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { MessageDTO } from "./types";

export async function loadMessages(roomId: string, opts: { after?: number; before?: number; limit?: number } = {}): Promise<MessageDTO[]> {
  const db = await getDb();
  const limit = Math.min(opts.limit ?? 80, 200);
  const where = and(
    eq(schema.messages.roomId, roomId),
    opts.after ? gt(schema.messages.seq, opts.after) : undefined,
    opts.before ? lt(schema.messages.seq, opts.before) : undefined,
  );
  let rows = opts.after
    ? await db.select().from(schema.messages).where(where).orderBy(asc(schema.messages.seq)).limit(limit)
    : (await db.select().from(schema.messages).where(where).orderBy(desc(schema.messages.seq)).limit(limit)).reverse();

  const approvalIds = rows.map((m) => m.meta.approvalId).filter((x): x is string => Boolean(x));
  const approvals = approvalIds.length
    ? await db
        .select({ a: schema.approvals, decider: schema.users.name })
        .from(schema.approvals)
        .leftJoin(schema.users, eq(schema.users.id, schema.approvals.decidedBy))
        .where(inArray(schema.approvals.id, approvalIds))
    : [];
  const byId = new Map(approvals.map((r) => [r.a.id, { ...r.a, decider: r.decider }]));
  rows = rows.filter(Boolean);
  return rows.map((m) => {
    const a = m.meta.approvalId ? byId.get(m.meta.approvalId) : undefined;
    return {
      id: m.id,
      authorType: m.authorType as MessageDTO["authorType"],
      authorId: m.authorId,
      kind: m.kind as MessageDTO["kind"],
      body: m.body,
      meta: m.meta,
      seq: m.seq,
      folded: Boolean(m.foldedInto),
      createdAt: m.createdAt.toISOString(),
      approval: a
        ? {
            id: a.id,
            status: a.status,
            summary: a.summary,
            tool: a.tool,
            args: a.args,
            decidedAt: a.decidedAt?.toISOString() ?? null,
            decidedByName: a.decider ?? null,
            error: (a.result as { error?: string } | null)?.error ?? null,
          }
        : undefined,
    };
  });
}

export async function loadMessage(id: string) {
  const db = await getDb();
  const [m] = await db.select({ roomId: schema.messages.roomId, seq: schema.messages.seq }).from(schema.messages).where(eq(schema.messages.id, id)).limit(1);
  if (!m) return null;
  const [one] = await loadMessages(m.roomId, { after: m.seq - 1, limit: 1 });
  return one ?? null;
}
