import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "./db";
import { handleFrom, newId, slugify, token } from "./ids";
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

export async function createWorkspace(
  userId: string,
  input: {
    name: string;
    templates: string[]; // the first one leads (Head of Agents)
    leadName?: string;
    key?: { provider: string; secret: string } | null;
    invites?: string[];
    ownerName?: string;
  },
) {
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

  // The lead agent can be renamed during onboarding; its @handle follows the new name.
  const lead = agents[0];
  if (lead && input.leadName?.trim() && input.leadName.trim() !== lead.name) {
    const name = input.leadName.trim().slice(0, 40);
    const taken = new Set(agents.slice(1).map((a) => a.handle));
    let handle = handleFrom(name);
    for (let i = 2; taken.has(handle); i++) handle = `${handleFrom(name)}${i}`;
    await db.update(schema.agents).set({ name, handle }).where(eq(schema.agents.id, lead.id));
    lead.name = name;
    lead.handle = handle;
  }
  if (lead) {
    await db.update(schema.agents).set({ role: `Head of Agents · ${lead.role}` }).where(eq(schema.agents.id, lead.id));
  }

  const invited = [];
  for (const email of (input.invites ?? []).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).slice(0, 20)) {
    await db.insert(schema.invites).values({ id: newId("inv"), workspaceId: workspace.id, email, role: "member", token: token(24), invitedBy: userId });
    invited.push(email);
  }

  const first = (input.ownerName ?? "").split(" ")[0];
  const others = agents.slice(1).map((a) => a.name);
  await postMessage(
    lead
      ? {
          roomId: general.id,
          authorType: "agent",
          authorId: lead.id,
          body: [
            `Hi${first ? ` ${first}` : ""}, I'm ${lead.name}, the Head of Agents for ${workspace.name}.`,
            others.length ? `${others.join(" and ")} ${others.length > 1 ? "are" : "is"} here with me.` : "",
            `Mention @${lead.handle} with anything you need done and I'll take it or hand it to the right agent. Anything that leaves the workspace comes back to you as a draft first.`,
            keyId ? "" : "One thing before we start: add a model key in Keys so we can work.",
            invited.length ? `I've saved invites for ${invited.join(", ")}. Their links are in Settings.` : "",
          ]
            .filter(Boolean)
            .join("\n\n"),
        }
      : { roomId: general.id, authorType: "system", authorId: null, kind: "notice", body: "This is your first room. Hire an agent from Agents to get started." },
  );
  return { workspace, general };
}
