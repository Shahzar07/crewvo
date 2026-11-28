import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "./db";
import { handleFrom, newId, slugify } from "./ids";
import { encryptSecret, last4, newWrappedDek } from "./vault";
import { provider as providerInfo } from "./catalog";
import { template } from "./templates";
import { postMessage } from "./runtime";
import type { Workspace } from "./db/schema";

export async function uniqueSlug(name: string) {
  const db = await getDb();
  const base = slugify(name);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const [hit] = await db.select({ id: schema.workspaces.id }).from(schema.workspaces).where(eq(schema.workspaces.slug, slug)).limit(1);
    if (!hit) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export function defaultModel(providerId: string) {
  return providerInfo(providerId)?.models[0]?.id ?? "claude-opus-5-5";
}

export async function addModelKey(workspace: Workspace, userId: string, input: { provider: string; label: string; secret: string; baseUrl?: string | null }) {
  const db = await getDb();
  const id = newId("key");
  const [key] = await db
    .insert(schema.modelKeys)
    .values({
      id,
      workspaceId: workspace.id,
      provider: input.provider,
      label: input.label,
      cipher: encryptSecret(workspace.wrappedDek, input.secret),
      last4: last4(input.secret),
      baseUrl: input.baseUrl || providerInfo(input.provider)?.defaultBaseUrl || null,
      createdBy: userId,
    })
    .returning();
  // Agents without a key start using this one.
  await db
    .update(schema.agents)
    .set({ modelKeyId: id, model: defaultModel(input.provider) })
    .where(and(eq(schema.agents.workspaceId, workspace.id), isNull(schema.agents.modelKeyId)));
  return key;
}

export async function createAgentFromTemplate(workspace: Workspace, userId: string, templateId: string, keyId: string | null, providerId: string | null) {
  const t = template(templateId);
  if (!t) return null;
  const db = await getDb();
  const taken = new Set(
    (await db.select({ h: schema.agents.handle }).from(schema.agents).where(eq(schema.agents.workspaceId, workspace.id))).map((r) => r.h),
  );
  let handle = handleFrom(t.name);
  for (let i = 2; taken.has(handle); i++) handle = `${handleFrom(t.name)}${i}`;
  const [agent] = await db
    .insert(schema.agents)
    .values({
      id: newId("agt"),
      workspaceId: workspace.id,
      name: t.name,
      handle,
      role: t.role,
      instructions: t.instructions,
      toolkits: t.toolkits,
      tone: t.tone,
      templateId: t.id,
      modelKeyId: keyId,
      model: defaultModel(providerId ?? "anthropic"),
      createdBy: userId,
    })
    .returning();
  return agent;
}

export async function createWorkspace(userId: string, input: { name: string; templates: string[]; key?: { provider: string; secret: string } | null }) {
  const db = await getDb();
  const [workspace] = await db
    .insert(schema.workspaces)
    .values({ id: newId("ws"), name: input.name, slug: await uniqueSlug(input.name), wrappedDek: newWrappedDek() })
    .returning();
  await db.insert(schema.members).values({ workspaceId: workspace.id, userId, role: "owner" });

  let keyId: string | null = null;
  if (input.key?.secret) {
    const key = await addModelKey(workspace, userId, {
      provider: input.key.provider,
      label: `${providerInfo(input.key.provider)?.name ?? input.key.provider} key`,
      secret: input.key.secret,
    });
    keyId = key.id;
  }

  const [general] = await db
    .insert(schema.rooms)
    .values({ id: newId("room"), workspaceId: workspace.id, name: "general", topic: "Everything that does not have a room yet", createdBy: userId })
    .returning();
  await db.insert(schema.roomMembers).values({ roomId: general.id, memberType: "user", memberId: userId });

  const agents = [];
  for (const t of input.templates.slice(0, 3)) {
    const agent = await createAgentFromTemplate(workspace, userId, t, keyId, input.key?.provider ?? null);
    if (agent) {
      agents.push(agent);
      await db.insert(schema.roomMembers).values({ roomId: general.id, memberType: "agent", memberId: agent.id });
    }
  }

  await postMessage({
    roomId: general.id,
    authorType: "system",
    authorId: null,
    kind: "notice",
    body: agents.length
      ? `${agents.map((a) => a.name).join(", ")} joined the room. Mention one with @${agents[0].handle} to give them work.`
      : "This is your first room. Hire an agent from Agents to get started.",
  });
  return { workspace, general };
}
