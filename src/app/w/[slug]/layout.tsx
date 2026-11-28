import { and, count, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { pendingApprovalCount, userWorkspaces, workspaceCtx } from "@/lib/workspace";
import { roomList } from "@/lib/room-list";
import { Shell } from "@/components/shell";
import { WorkspaceLive } from "@/components/live";

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await workspaceCtx(slug);
  const db = await getDb();
  const [workspaces, rooms, pending, [agents]] = await Promise.all([
    userWorkspaces(ctx.user.id),
    roomList(ctx.workspace.id, ctx.user.id),
    pendingApprovalCount(ctx.workspace.id),
    db
      .select({ n: count() })
      .from(schema.agents)
      .where(and(eq(schema.agents.workspaceId, ctx.workspace.id), isNull(schema.agents.archivedAt))),
  ]);

  return (
    <>
      <WorkspaceLive workspaceId={ctx.workspace.id} />
      <Shell
        workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, slug: ctx.workspace.slug, plan: ctx.workspace.plan }}
        workspaces={workspaces}
        rooms={rooms}
        pending={pending}
        agentCount={Number(agents?.n ?? 0)}
        user={{ id: ctx.user.id, name: ctx.user.name, email: ctx.user.email }}
      >
        {children}
      </Shell>
    </>
  );
}
