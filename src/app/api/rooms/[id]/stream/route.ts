import { currentUser } from "@/lib/auth";
import { roomAccess } from "@/lib/workspace";
import { subscribe } from "@/lib/bus";
import { sse } from "@/lib/sse";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await roomAccess(id, user.id))) return new Response("Forbidden", { status: 403 });
  return sse(req, (send) => subscribe(id, (e) => send(e)));
}
