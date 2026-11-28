import { redirect } from "next/navigation";
import { workspaceCtx } from "@/lib/workspace";
import { roomList } from "@/lib/room-list";

export default async function RoomsIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, user } = await workspaceCtx(slug);
  const rooms = await roomList(workspace.id, user.id);
  redirect(rooms[0] ? `/w/${slug}/r/${rooms[0].id}` : `/w/${slug}/rooms/new`);
}
