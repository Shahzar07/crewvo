import type { MessageMeta } from "./db/schema";

export type ApprovalDTO = {
  id: string;
  status: string;
  summary: string;
  tool: string;
  args: Record<string, unknown>;
  decidedAt: string | null;
  decidedByName?: string | null;
  error?: string | null;
};

export type MessageDTO = {
  id: string;
  authorType: "user" | "agent" | "system";
  authorId: string | null;
  kind: "text" | "draft" | "notice";
  body: string;
  meta: MessageMeta;
  seq: number;
  folded: boolean;
  createdAt: string;
  approval?: ApprovalDTO;
};

export type AuthorDTO = { id: string; name: string; kind: "user" | "agent"; tone?: string; handle?: string; role?: string; seed?: string };

export type CardDTO = {
  id: string;
  level: number;
  title: string;
  summary: string;
  sourceTokens: number;
  parentId: string | null;
  createdAt: string;
};
