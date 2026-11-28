import "server-only";
import { generateText } from "ai";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, or } from "drizzle-orm";
import { getDb, schema } from "./db";
import { newId } from "./ids";
import { smallModelFor } from "./models";
import { managedSmallModel, recordModelUsage } from "./billing";
import type { MemoryCard, Message, Workspace } from "./db/schema";

/**
 * Folded memory.
 * - The latest KEEP_VERBATIM messages always stay word for word.
 * - Older messages fold into cards once they add up to FOLD_TOKENS (~20K tokens → ~1,200-token card).
 * - Every ROLLUP cards of one level roll into a card one level up.
 * - Originals are never deleted. Agents can search, inspect and unfold.
 */
export const KEEP_VERBATIM = 32;
export const FOLD_TOKENS = Number(process.env.CREWVO_FOLD_TOKENS ?? 20_000);
export const CARD_TOKENS = 1_200;
export const ROLLUP = 4;

export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

const g = globalThis as unknown as { __crewvoFolding?: Set<string> };
const folding = g.__crewvoFolding ?? (g.__crewvoFolding = new Set());

type Named = (m: Message) => string;

function transcript(msgs: Message[], name: Named) {
  return msgs.map((m) => `[${m.createdAt.toISOString().slice(0, 16)}] ${name(m)}: ${m.body}`).join("\n");
}

async function summarize(workspace: Workspace, preferKeyId: string | null, text: string, kind: "messages" | "cards") {
  // The workspace's own key first (never billed); on paid plans, Crewvo's managed small model (billed as AI credits).
  const own = await smallModelFor(workspace, preferKeyId);
  const managed = own ? null : await managedSmallModel(workspace);
  const lm = own?.lm ?? managed?.lm;
  if (!lm) return null;
  const res = await generateText({
    model: lm,
    maxOutputTokens: CARD_TOKENS + 200,
    system:
      "You compress a team chat into a memory card that agents will read later. Keep names, decisions, numbers, dates, commitments, open questions and who owns what. Drop small talk. Never invent anything. Reply as:\nTITLE: <under 8 words>\n<summary as short bullet lines, at most 1,200 tokens>",
    prompt: kind === "messages" ? `Chat to fold:\n\n${text}` : `Memory cards to roll up into one:\n\n${text}`,
  });
  await recordModelUsage({
    ws: workspace,
    agentId: null,
    kind: "fold",
    access: own ? { mode: "byok", key: own.key, model: own.model } : { mode: "managed", providerId: managed!.providerId, model: managed!.model },
    inputTokens: res.usage.inputTokens ?? 0,
    outputTokens: res.usage.outputTokens ?? 0,
  });
  const [first, ...rest] = res.text.trim().split("\n");
  const title = first.replace(/^TITLE:\s*/i, "").trim().slice(0, 80) || "Earlier conversation";
  return { title, summary: rest.join("\n").trim() || res.text.trim() };
}

export async function maybeFold(workspace: Workspace, roomId: string, name: Named, preferKeyId: string | null = null) {
  if (folding.has(roomId)) return;
  folding.add(roomId);
  try {
    const db = await getDb();
    // Level 0: fold old messages.
    for (;;) {
      const unfolded = await db
        .select()
        .from(schema.messages)
        .where(and(eq(schema.messages.roomId, roomId), isNull(schema.messages.foldedInto)))
        .orderBy(asc(schema.messages.seq));
      const candidates = unfolded.slice(0, Math.max(0, unfolded.length - KEEP_VERBATIM));
      const total = candidates.reduce((n, m) => n + estimateTokens(m.body), 0);
      if (total < FOLD_TOKENS) break;
      const chunk: Message[] = [];
      let tokens = 0;
      for (const m of candidates) {
        chunk.push(m);
        tokens += estimateTokens(m.body);
        if (tokens >= FOLD_TOKENS) break;
      }
      const card = await summarize(workspace, preferKeyId, transcript(chunk, name), "messages");
      if (!card) return;
      const id = newId("card");
      await db.insert(schema.memoryCards).values({
        id,
        roomId,
        level: 0,
        title: card.title,
        summary: card.summary,
        fromSeq: chunk[0].seq,
        toSeq: chunk[chunk.length - 1].seq,
        sourceTokens: tokens,
      });
      await db
        .update(schema.messages)
        .set({ foldedInto: id })
        .where(inArray(schema.messages.id, chunk.map((m) => m.id)));
    }
    // Roll up: every ROLLUP top-level cards of the same level become one card a level higher.
    for (let level = 0; level < 6; level++) {
      const open = await db
        .select()
        .from(schema.memoryCards)
        .where(and(eq(schema.memoryCards.roomId, roomId), eq(schema.memoryCards.level, level), isNull(schema.memoryCards.parentId)))
        .orderBy(asc(schema.memoryCards.fromSeq));
      if (open.length < ROLLUP) continue;
      const group = open.slice(0, ROLLUP);
      const text = group.map((c) => `## ${c.title}\n${c.summary}`).join("\n\n");
      const card = await summarize(workspace, preferKeyId, text, "cards");
      if (!card) return;
      const id = newId("card");
      await db.insert(schema.memoryCards).values({
        id,
        roomId,
        level: level + 1,
        title: card.title,
        summary: card.summary,
        fromSeq: group[0].fromSeq,
        toSeq: group[group.length - 1].toSeq,
        sourceTokens: group.reduce((n, c) => n + c.sourceTokens, 0),
      });
      await db
        .update(schema.memoryCards)
        .set({ parentId: id })
        .where(inArray(schema.memoryCards.id, group.map((c) => c.id)));
    }
  } catch (err) {
    console.error("[memory] fold failed", err);
  } finally {
    folding.delete(roomId);
  }
}

/** What an agent sees: top-level cards, then everything not yet folded. */
export async function roomContext(roomId: string) {
  const db = await getDb();
  const cards = await db
    .select()
    .from(schema.memoryCards)
    .where(and(eq(schema.memoryCards.roomId, roomId), isNull(schema.memoryCards.parentId)))
    .orderBy(asc(schema.memoryCards.fromSeq));
  const recent = await db
    .select()
    .from(schema.messages)
    .where(and(eq(schema.messages.roomId, roomId), isNull(schema.messages.foldedInto)))
    .orderBy(desc(schema.messages.seq))
    .limit(KEEP_VERBATIM + 200);
  return { cards, recent: recent.reverse() };
}

export async function searchMemory(roomIds: string[], query: string) {
  if (!roomIds.length) return { messages: [], cards: [] };
  const db = await getDb();
  const terms = query.split(/\s+/).filter((t) => t.length > 2).slice(0, 5);
  const like = (col: typeof schema.messages.body | typeof schema.memoryCards.summary) =>
    terms.length ? or(...terms.map((t) => ilike(col, `%${t}%`))) : ilike(col, `%${query}%`);
  const messages = await db
    .select({ id: schema.messages.id, roomId: schema.messages.roomId, body: schema.messages.body, at: schema.messages.createdAt, card: schema.messages.foldedInto })
    .from(schema.messages)
    .where(and(inArray(schema.messages.roomId, roomIds), like(schema.messages.body)))
    .orderBy(desc(schema.messages.seq))
    .limit(10);
  const cards = await db
    .select({ id: schema.memoryCards.id, roomId: schema.memoryCards.roomId, title: schema.memoryCards.title, level: schema.memoryCards.level })
    .from(schema.memoryCards)
    .where(and(inArray(schema.memoryCards.roomId, roomIds), like(schema.memoryCards.summary)))
    .limit(5);
  return { messages: messages.map((m) => ({ ...m, body: m.body.slice(0, 500) })), cards };
}

export async function inspectCard(roomIds: string[], cardId: string) {
  const db = await getDb();
  const [card] = await db
    .select()
    .from(schema.memoryCards)
    .where(and(eq(schema.memoryCards.id, cardId), inArray(schema.memoryCards.roomId, roomIds)))
    .limit(1);
  if (!card) return null;
  const children = await db
    .select({ id: schema.memoryCards.id, title: schema.memoryCards.title, level: schema.memoryCards.level })
    .from(schema.memoryCards)
    .where(eq(schema.memoryCards.parentId, card.id))
    .orderBy(asc(schema.memoryCards.fromSeq));
  return { card, children };
}

export async function unfoldCard(roomIds: string[], cardId: string, limit = 120) {
  const found = await inspectCard(roomIds, cardId);
  if (!found) return null;
  const db = await getDb();
  const originals = await db
    .select()
    .from(schema.messages)
    .where(
      and(
        eq(schema.messages.roomId, found.card.roomId),
        gte(schema.messages.seq, found.card.fromSeq),
        lte(schema.messages.seq, found.card.toSeq),
      ),
    )
    .orderBy(asc(schema.messages.seq))
    .limit(limit);
  return { card: found.card, messages: originals };
}

export type { MemoryCard };
