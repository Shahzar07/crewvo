import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { pendingApprovalCount, userWorkspaces, visibleRooms, workspaceCtx } from "@/lib/workspace";
import { Sidebar } from "@/components/sidebar";
import { WorkspaceLive } from "@/components/live";

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await workspaceCtx(slug);
  const db = await getDb();
  const [workspaces, rooms, pending, agents] = await Promise.all([
    userWorkspaces(ctx.user.id),
    visibleRooms(ctx.workspace.id, ctx.user.id),
    pendingApprovalCount(ctx.workspace.id),
    db
      .select({ id: schema.agents.id, archivedAt: schema.agents.archivedAt })
      .from(schema.agents)
      .where(eq(schema.agents.workspaceId, ctx.workspace.id)),
  ]);

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <WorkspaceLive workspaceId={ctx.workspace.id} />
      <Sidebar
        workspace={{ id: ctx.workspace.id, name: ctx.workspace.name, slug: ctx.workspace.slug, plan: ctx.workspace.plan }}
        workspaces={workspaces}
        rooms={rooms.map((r) => ({ id: r.id, name: r.name, visibility: r.visibility }))}
        pending={pending}
        agentCount={agents.filter((a) => !a.archivedAt).length}
        user={{ name: ctx.user.name, email: ctx.user.email }}
      />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
