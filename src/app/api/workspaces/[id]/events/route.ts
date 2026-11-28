import { subscribeWorkspace } from "@/lib/bus";
import { workspaceCtxById } from "@/lib/workspace";
import { sse } from "@/lib/sse";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await workspaceCtxById(id);
  } catch {
    return new Response("Forbidden", { status: 403 });
  }
  return sse(req, (send) => subscribeWorkspace(id, (e) => send(e)));
}
