import "server-only";
import type { LanguageModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { decryptSecret } from "./vault";
import { provider as providerInfo, PROVIDERS } from "./catalog";
import type { ModelKey, Workspace } from "./db/schema";

export function languageModel(key: ModelKey, apiKey: string, model: string): LanguageModel {
  switch (key.provider) {
    case "openai":
      return createOpenAI({ apiKey })(model);
    case "anthropic":
      return createAnthropic({ apiKey })(model);
    case "google":
      return createGoogleGenerativeAI({ apiKey })(model);
    case "groq":
      return createGroq({ apiKey })(model);
    case "openrouter":
    case "ollama": {
      const baseURL = key.baseUrl || providerInfo(key.provider)?.defaultBaseUrl || "";
      return createOpenAICompatible({ name: key.provider, apiKey, baseURL })(model);
    }
    default:
      throw new Error(`Unknown provider ${key.provider}`);
  }
}

export async function resolveKey(workspace: Workspace, keyId: string | null) {
  if (!keyId) return null;
  const db = await getDb();
  const [key] = await db
    .select()
    .from(schema.modelKeys)
    .where(and(eq(schema.modelKeys.id, keyId), eq(schema.modelKeys.workspaceId, workspace.id)))
    .limit(1);
  if (!key) return null;
  return { key, apiKey: decryptSecret(workspace.wrappedDek, key.cipher) };
}

/** Pick a small, cheap model from the workspace's keys for background work like memory folding. */
export async function smallModelFor(workspace: Workspace, preferKeyId?: string | null) {
  const db = await getDb();
  const keys = await db.select().from(schema.modelKeys).where(eq(schema.modelKeys.workspaceId, workspace.id));
  const ordered = [...keys].sort((a, b) => (a.id === preferKeyId ? -1 : b.id === preferKeyId ? 1 : 0));
  for (const key of ordered) {
    const small = PROVIDERS.find((p) => p.id === key.provider)?.models.find((m) => m.small);
    if (small) {
      const apiKey = decryptSecret(workspace.wrappedDek, key.cipher);
      return { key, model: small.id, lm: languageModel(key, apiKey, small.id) };
    }
  }
  return null;
}
