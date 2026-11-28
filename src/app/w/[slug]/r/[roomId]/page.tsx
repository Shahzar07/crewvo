import { notFound } from "next/navigation";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { canSeeRoom, workspaceCtx } from "@/lib/workspace";
import { loadMessages } from "@/lib/room-data";
import { KEEP_VERBATIM } from "@/lib/memory";
import { markRead } from "@/lib/room-list";
import { RoomView } from "@/components/room/room-view";
import type { AuthorDTO, CardDTO } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const db = await getDb();
  const [room] = await db.select({ name: schema.rooms.name }).from(schema.rooms).where(eq(schema.rooms.id, roomId)).limit(1);
  return { title: room ? `#${room.name}` : "Room" };
}

export default async function RoomPage({ params }: { params: Promise<{ slug: string; roomId: string }> }) {
  const { slug, roomId } = await params;
  const ctx = await workspaceCtx(slug);
  const room = await canSeeRoom(roomId, ctx.workspace.id, ctx.user.id);
  if (!room) notFound();
  const db = await getDb();
  await markRead(room.id, ctx.user.id);

  const [messages, people, agents, roomMembers, cards, [{ unfolded }]] = await Promise.all([
    loadMessages(room.id),
    db
      .select({ id: schema.users.id, name: schema.users.name })
      .from(schema.users)
      .innerJoin(schema.members, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.members.workspaceId, ctx.workspace.id)),
    db.select().from(schema.agents).where(eq(schema.agents.workspaceId, ctx.workspace.id)),
    db.select().from(schema.roomMembers).where(eq(schema.roomMembers.roomId, room.id)),
    db.select().from(schema.memoryCards).where(eq(schema.memoryCards.roomId, room.id)).orderBy(asc(schema.memoryCards.fromSeq)),
    db
      .select({ unfolded: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.roomId, room.id), isNull(schema.messages.foldedInto))),
  ]);

  const authors: AuthorDTO[] = [
    ...people.map((p) => ({ id: p.id, name: p.name, kind: "user" as const })),
    ...agents.map((a) => ({ id: a.id, name: a.name, kind: "agent" as const, tone: a.tone, handle: a.handle, role: a.role })),
  ];
  const memberAgentIds = roomMembers.filter((m) => m.memberType === "agent").map((m) => m.memberId);
  const memberUserIds = roomMembers.filter((m) => m.memberType === "user").map((m) => m.memberId);

  return (
    <RoomView
      workspace={{ id: ctx.workspace.id, slug: ctx.workspace.slug }}
      me={{ id: ctx.user.id, name: ctx.user.name }}
      room={{ id: room.id, name: room.name, topic: room.topic, visibility: room.visibility }}
      initialMessages={messages}
      authors={authors}
      roomAgentIds={memberAgentIds}
      roomUserIds={memberUserIds}
      availableAgents={agents.filter((a) => !a.archivedAt).map((a) => ({ id: a.id, name: a.name, role: a.role, tone: a.tone, handle: a.handle }))}
      cards={cards.map<CardDTO>((c) => ({
        id: c.id,
        level: c.level,
        title: c.title,
        summary: c.summary,
        sourceTokens: c.sourceTokens,
        parentId: c.parentId,
        createdAt: c.createdAt.toISOString(),
      }))}
      verbatim={Math.min(KEEP_VERBATIM, unfolded)}
      unfolded={unfolded}
    />
  );
}
