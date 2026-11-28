import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import { visibleRooms } from "./workspace";

export type RoomListItem = {
  id: string;
  name: string;
  topic: string;
  visibility: string;
  last: { body: string; author: string; authorKind: "user" | "agent" | "system"; tone?: string; at: string } | null;
  unread: number;
  agents: { name: string; tone: string }[];
};

type Row = Record<string, unknown>;
const rowsOf = (r: unknown): Row[] => ((r as { rows?: Row[] }).rows ?? (r as Row[])) ?? [];

/** Rooms for the sidebar: last message, unread count for this person, and the agents in each. */
export async function roomList(workspaceId: string, userId: string): Promise<RoomListItem[]> {
  const db = await getDb();
  const rooms = await visibleRooms(workspaceId, userId);
  if (!rooms.length) return [];
  const ids = rooms.map((r) => r.id);
  const idList = sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );

  const [lastRes, unreadRes, people, agentRows] = await Promise.all([
    db.execute(sql`
      select distinct on (room_id) room_id, body, author_type, author_id, kind, created_at
      from messages where room_id in (${idList})
      order by room_id, seq desc`),
    db.execute(sql`
      select m.room_id, count(*)::int as n
      from messages m
      join room_members rm on rm.room_id = m.room_id and rm.member_type = 'user' and rm.member_id = ${userId}
      where m.room_id in (${idList})
        and (rm.last_read_at is null or m.created_at > rm.last_read_at)
        and not (m.author_type = 'user' and m.author_id = ${userId})
        and m.author_type <> 'system'
      group by m.room_id`),
    db
      .select({ id: schema.users.id, name: schema.users.name })
      .from(schema.users)
      .innerJoin(schema.members, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.members.workspaceId, workspaceId)),
    db
      .select({ roomId: schema.roomMembers.roomId, id: schema.agents.id, name: schema.agents.name, tone: schema.agents.tone })
      .from(schema.roomMembers)
      .innerJoin(schema.agents, eq(schema.agents.id, schema.roomMembers.memberId))
      .where(eq(schema.agents.workspaceId, workspaceId)),
  ]);

  const names = new Map<string, { name: string; tone?: string }>(people.map((p) => [p.id, { name: p.name }]));
  for (const a of agentRows) names.set(a.id, { name: a.name, tone: a.tone });
  const last = new Map(rowsOf(lastRes).map((r) => [String(r.room_id), r]));
  const unread = new Map(rowsOf(unreadRes).map((r) => [String(r.room_id), Number(r.n)]));

  return rooms
    .map((room) => {
      const l = last.get(room.id);
      const author = l?.author_id ? names.get(String(l.author_id)) : undefined;
      const kind = String(l?.author_type ?? "system") as "user" | "agent" | "system";
      const body = l ? (String(l.kind) === "draft" ? "Drafted a message for approval" : String(l.body)) : "";
      return {
        id: room.id,
        name: room.name,
        topic: room.topic,
        visibility: room.visibility,
        last: l
          ? {
              body: body.replace(/\s+/g, " ").slice(0, 120),
              author: kind === "system" ? "" : (author?.name ?? "Someone"),
              authorKind: kind,
              tone: author?.tone,
              at: new Date(String(l.created_at)).toISOString(),
            }
          : null,
        unread: unread.get(room.id) ?? 0,
        agents: agentRows.filter((a) => a.roomId === room.id).map((a) => ({ name: a.name, tone: a.tone })),
      };
    })
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
}

export async function markRead(roomId: string, userId: string) {
  const db = await getDb();
  await db.execute(sql`update room_members set last_read_at = now() where room_id = ${roomId} and member_type = 'user' and member_id = ${userId}`);
}
