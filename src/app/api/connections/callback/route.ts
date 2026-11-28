import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { connectionStatus } from "@/lib/integrations";
import { audit } from "@/lib/workspace";

export const dynamic = "force-dynamic";

/**
 * Composio sends the person here after its Connect Link. We confirm the connection's real
 * state with Composio (never trusting query parameters alone) and return them to Apps.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = process.env.APP_URL ?? url.origin;
  const user = await currentUser();
  if (!user) return NextResponse.redirect(`${base}/login`);

  const connectionId = url.searchParams.get("c") ?? "";
  const db = await getDb();
  const [row] = await db
    .select({ c: schema.connections, ws: schema.workspaces })
    .from(schema.connections)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.connections.workspaceId))
    .where(and(eq(schema.connections.id, connectionId), eq(schema.connections.ownerUserId, user.id)))
    .limit(1);
  if (!row) return NextResponse.redirect(`${base}/app`);

  if (row.c.externalId) {
    const status = await connectionStatus(row.ws, row.c.externalId).catch(() => "pending" as const);
    if (status !== row.c.status) {
      await db.update(schema.connections).set({ status }).where(eq(schema.connections.id, row.c.id));
      if (status === "active") await audit(row.ws.id, "user", user.id, "connection.active", row.c.toolkit);
    }
  }
  return NextResponse.redirect(`${base}/w/${row.ws.slug}/connections`);
}
