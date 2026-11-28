import "server-only";
import { Composio } from "@composio/core";
import { decryptSecret } from "./vault";
import type { Connection, Workspace } from "./db/schema";

/**
 * Integrations sit behind this module so the vendor can be swapped (Nango, raw MCP)
 * without touching the agent runtime. Today: Composio.
 */

export type RawTool = {
  slug: string;
  name: string;
  description: string;
  toolkit: string;
  parameters: Record<string, unknown>;
};

/** Composio user id: one per member per workspace, never shared across workspaces. */
export function externalUserId(workspaceId: string, userId: string) {
  return `${workspaceId}:${userId}`;
}

export function composioKeySource(workspace: Workspace): "own" | "managed" | null {
  if (workspace.composioKeyCipher) return "own";
  if (process.env.COMPOSIO_API_KEY) return "managed";
  return null;
}

function client(workspace: Workspace): Composio | null {
  const apiKey = workspace.composioKeyCipher
    ? decryptSecret(workspace.wrappedDek, workspace.composioKeyCipher)
    : process.env.COMPOSIO_API_KEY;
  if (!apiKey) return null;
  return new Composio({ apiKey });
}

/**
 * Starts a Connect Link for one member and one toolkit, through a Composio session for that member.
 * Composio sends the person back to `callbackUrl` when they finish.
 */
export async function startConnection(workspace: Workspace, userId: string, toolkit: string, callbackUrl?: string) {
  const c = client(workspace);
  if (!c) throw new Error("Add a Composio key in Keys before connecting apps");
  const session = await c.create(externalUserId(workspace.id, userId), { manageConnections: false });
  const req = await session.authorize(toolkit, callbackUrl ? { callbackUrl } : undefined);
  return { externalId: req.id, redirectUrl: req.redirectUrl ?? null };
}

export async function connectionStatus(workspace: Workspace, externalId: string): Promise<"pending" | "active" | "failed"> {
  const c = client(workspace);
  if (!c) return "pending";
  const acct = await c.connectedAccounts.get(externalId);
  const s = String(acct.status).toUpperCase();
  if (s === "ACTIVE") return "active";
  if (s === "FAILED" || s === "EXPIRED" || s === "REVOKED" || s === "INACTIVE") return "failed";
  return "pending";
}

export async function toolsForToolkit(workspace: Workspace, toolkit: string, limit = 12): Promise<RawTool[]> {
  const c = client(workspace);
  if (!c) return [];
  const list = await c.tools.getRawComposioTools({ toolkits: [toolkit], limit, important: true });
  return list.map((t) => ({
    slug: t.slug,
    name: t.name,
    description: t.description ?? t.name,
    toolkit,
    parameters: (t.inputParameters as Record<string, unknown>) ?? { type: "object", properties: {} },
  }));
}

export async function executeTool(workspace: Workspace, connection: Connection, slug: string, args: Record<string, unknown>) {
  const c = client(workspace);
  if (!c) throw new Error("No Composio key configured");
  const res = await c.tools.execute(slug, {
    userId: externalUserId(workspace.id, connection.ownerUserId),
    connectedAccountId: connection.externalId ?? undefined,
    arguments: args,
    dangerouslySkipVersionCheck: true,
  });
  return { ok: res.successful, data: res.data, error: res.error };
}

/** Tools that change the outside world stop at an approval gate. */
const OUTBOUND = /(SEND|POST|PUBLISH|REPLY|FORWARD|DELETE|REMOVE|TRASH|ARCHIVE|CREATE|UPDATE|INVITE|TWEET|SHARE|MOVE|CANCEL|PAY|REFUND|CHARGE|PATCH|UPLOAD)/;
const SAFE = /(DRAFT|LIST|GET|FETCH|SEARCH|FIND|READ|RETRIEVE|LOOKUP)/;

export function isOutbound(slug: string) {
  const s = slug.toUpperCase();
  if (/CREATE_EMAIL_DRAFT|CREATE_DRAFT/.test(s)) return false; // drafts stay inside the mailbox
  if (OUTBOUND.test(s)) return true;
  return !SAFE.test(s); // unknown verbs are treated as outbound
}
