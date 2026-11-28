import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { roomAccess } from "@/lib/workspace";
import { loadMessages } from "@/lib/room-data";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await roomAccess(id, user.id))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(req.url);
  const after = Number(url.searchParams.get("after") ?? 0) || undefined;
  const before = Number(url.searchParams.get("before") ?? 0) || undefined;
  return NextResponse.json({ messages: await loadMessages(id, { after, before }) });
}
