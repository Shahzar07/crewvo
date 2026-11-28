import "server-only";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb, schema } from "./db";
import { requireUser } from "./auth";
import { newId } from "./ids";
import type { User, Workspace } from "./db/schema";

export type Ctx = { user: User; workspace: Workspace; role: string };

/** Resolve the workspace from its slug and check the current user is a member. */
export const workspaceCtx = cache(async (slug: string): Promise<Ctx> => {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({ workspace: schema.workspaces, role: schema.members.role })
    .from(schema.workspaces)
    .innerJoin(schema.members, eq(schema.members.workspaceId, schema.workspaces.id))
    .where(and(eq(schema.workspaces.slug, slug), eq(schema.members.userId, user.id)))
    .limit(1);
  if (!rows[0]) notFound();
  return { user, workspace: rows[0].workspace, role: rows[0].role };
});

export async function workspaceCtxById(workspaceId: string): Promise<Ctx> {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({ workspace: schema.workspaces, role: schema.members.role })
    .from(schema.workspaces)
    .innerJoin(schema.members, eq(schema.members.workspaceId, schema.workspaces.id))
    .where(and(eq(schema.workspaces.id, workspaceId), eq(schema.members.userId, user.id)))
    .limit(1);
  if (!rows[0]) throw new Error("Not a member of this workspace");
  return { user, workspace: rows[0].workspace, role: rows[0].role };
}

export function isAdmin(ctx: Ctx) {
  return ctx.role === "owner" || ctx.role === "admin";
}

export async function userWorkspaces(userId: string) {
  const db = await getDb();
  return db
    .select({ id: schema.workspaces.id, name: schema.workspaces.name, slug: schema.workspaces.slug, plan: schema.workspaces.plan })
    .from(schema.workspaces)
    .innerJoin(schema.members, eq(schema.members.workspaceId, schema.workspaces.id))
    .where(eq(schema.members.userId, userId))
    .orderBy(asc(schema.workspaces.createdAt));
}

export async function goToFirstWorkspace(userId: string): Promise<never> {
  const list = await userWorkspaces(userId);
  if (list[0]) redirect(`/w/${list[0].slug}`);
  redirect("/onboarding");
}

/** Rooms a user can see: every public room, plus private rooms they belong to. */
export async function visibleRooms(workspaceId: string, userId: string) {
  const db = await getDb();
  return db
    .select()
    .from(schema.rooms)
    .where(
      and(
        eq(schema.rooms.workspaceId, workspaceId),
        isNull(schema.rooms.archivedAt),
        or(
          eq(schema.rooms.visibility, "public"),
          inArray(
            schema.rooms.id,
            db
              .select({ id: schema.roomMembers.roomId })
              .from(schema.roomMembers)
              .where(and(eq(schema.roomMembers.memberType, "user"), eq(schema.roomMembers.memberId, userId))),
          ),
        ),
      ),
    )
    .orderBy(asc(schema.rooms.createdAt));
}

/** For API routes: checks workspace membership and room visibility from the room id alone. */
export async function roomAccess(roomId: string, userId: string) {
  const db = await getDb();
  const [room] = await db.select().from(schema.rooms).where(eq(schema.rooms.id, roomId)).limit(1);
  if (!room) return null;
  const [member] = await db
    .select()
    .from(schema.members)
    .where(and(eq(schema.members.workspaceId, room.workspaceId), eq(schema.members.userId, userId)))
    .limit(1);
  if (!member) return null;
  return canSeeRoom(roomId, room.workspaceId, userId);
}

export async function canSeeRoom(roomId: string, workspaceId: string, userId: string) {
  const rooms = await visibleRooms(workspaceId, userId);
  return rooms.find((r) => r.id === roomId) ?? null;
}

export async function audit(
  workspaceId: string,
  actorType: "user" | "agent" | "system",
  actorId: string | null,
  action: string,
  target?: string,
  meta: Record<string, unknown> = {},
) {
  const db = await getDb();
  await db.insert(schema.auditLog).values({ id: newId("aud"), workspaceId, actorType, actorId, action, target, meta });
}

export async function pendingApprovalCount(workspaceId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.approvals)
    .where(and(eq(schema.approvals.workspaceId, workspaceId), eq(schema.approvals.status, "pending")));
  return row?.n ?? 0;
}
