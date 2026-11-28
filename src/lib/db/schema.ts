import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  boolean,
  primaryKey,
  index,
  bigint,
  doublePrecision,
} from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  clerkId: text("clerk_id").unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"), // unused with Clerk; kept for self-hosters on the legacy path
  createdAt: createdAt(),
});

export const sessions = pgTable("sessions", {
  id: id(), // sha256 of the cookie token
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const workspaces = pgTable("workspaces", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("free"), // free | starter | team | agency
  wrappedDek: text("wrapped_dek").notNull(), // data key, wrapped by the master key
  composioKeyCipher: text("composio_key_cipher"), // BYO Composio key, encrypted with the data key
  composioKeyLast4: text("composio_key_last4"),
  // Billing (Polar). The workspace id is the Polar external customer id.
  polarCustomerId: text("polar_customer_id"),
  subscriptionId: text("subscription_id"),
  subscriptionStatus: text("subscription_status"), // active | trialing | past_due | canceled | revoked
  periodStart: timestamp("period_start", { withTimezone: true }),
  periodEnd: timestamp("period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  paygEnabled: boolean("payg_enabled").notNull().default(false),
  // Agency client workspaces bill to their agency's workspace.
  parentWorkspaceId: text("parent_workspace_id"),
  createdAt: createdAt(),
});

export const members = pgTable(
  "members",
  {
    workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"), // owner | admin | member
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] })],
);

export const invites = pgTable("invites", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull().default("member"),
  token: text("token").notNull().unique(),
  invitedBy: text("invited_by").notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const modelKeys = pgTable("model_keys", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // openai | anthropic | google | groq | openrouter | ollama
  label: text("label").notNull(),
  cipher: text("cipher").notNull(), // iv.tag.ciphertext, base64
  last4: text("last4").notNull(),
  baseUrl: text("base_url"),
  status: text("status").notNull().default("untested"), // untested | ok | failed
  lastTestedAt: timestamp("last_tested_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdBy: text("created_by").notNull(),
  createdAt: createdAt(),
});

export const agents = pgTable("agents", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  handle: text("handle").notNull(), // used for @mentions
  role: text("role").notNull(),
  instructions: text("instructions").notNull(),
  modelKeyId: text("model_key_id").references(() => modelKeys.id, { onDelete: "set null" }),
  model: text("model").notNull(),
  templateId: text("template_id"),
  toolkits: jsonb("toolkits").$type<string[]>().notNull().default([]),
  tone: text("tone").notNull().default("sage"), // avatar tone
  createdBy: text("created_by").notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const rooms = pgTable("rooms", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  topic: text("topic").notNull().default(""),
  visibility: text("visibility").notNull().default("public"), // public | private
  createdBy: text("created_by").notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const roomMembers = pgTable(
  "room_members",
  {
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    memberType: text("member_type").notNull(), // user | agent
    memberId: text("member_id").notNull(),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.roomId, t.memberType, t.memberId] })],
);

export type MessageMeta = {
  approvalId?: string;
  workflowRunId?: string;
  toolCalls?: { tool: string; ok: boolean; summary?: string }[];
  usage?: { inputTokens: number; outputTokens: number };
  error?: boolean;
  channel?: string;
};

export const messages = pgTable(
  "messages",
  {
    id: id(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    authorType: text("author_type").notNull(), // user | agent | system
    authorId: text("author_id"),
    kind: text("kind").notNull().default("text"), // text | draft | notice
    body: text("body").notNull(),
    meta: jsonb("meta").$type<MessageMeta>().notNull().default({}),
    foldedInto: text("folded_into"), // memory card id once folded
    seq: bigint("seq", { mode: "number" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("messages_room_seq").on(t.roomId, t.seq)],
);

export const memoryCards = pgTable(
  "memory_cards",
  {
    id: id(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    level: integer("level").notNull().default(0),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    fromSeq: bigint("from_seq", { mode: "number" }).notNull(),
    toSeq: bigint("to_seq", { mode: "number" }).notNull(),
    sourceTokens: integer("source_tokens").notNull(),
    parentId: text("parent_id"),
    createdAt: createdAt(),
  },
  (t) => [index("memory_room_level").on(t.roomId, t.level)],
);

export const connections = pgTable("connections", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  ownerUserId: text("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  toolkit: text("toolkit").notNull(),
  externalId: text("external_id"), // Composio connected account id
  status: text("status").notNull().default("pending"), // pending | active | failed
  access: text("access").notNull().default("owner"), // owner | workspace
  createdAt: createdAt(),
});

export const approvals = pgTable("approvals", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  agentId: text("agent_id").notNull(),
  connectionId: text("connection_id"),
  tool: text("tool").notNull(),
  summary: text("summary").notNull(),
  args: jsonb("args").$type<Record<string, unknown>>().notNull(),
  status: text("status").notNull().default("pending"), // pending | approved | rejected | failed
  decidedBy: text("decided_by"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  result: jsonb("result").$type<unknown>(),
  createdAt: createdAt(),
});

export const workflows = pgTable("workflows", {
  id: id(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  agentId: text("agent_id").notNull().references(() => agents.id, { onDelete: "cascade" }),
  roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  prompt: text("prompt").notNull(),
  schedule: text("schedule").notNull().default("manual"), // manual | hourly | daily | weekdays | weekly
  hour: integer("hour").notNull().default(9), // UTC hour for daily/weekly schedules
  enabled: boolean("enabled").notNull().default(true),
  nextRunAt: timestamp("next_run_at", { withTimezone: true }),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  createdAt: createdAt(),
});

export const workflowRuns = pgTable("workflow_runs", {
  id: id(),
  workflowId: text("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("running"), // running | succeeded | failed
  trigger: text("trigger").notNull(), // schedule | manual
  output: text("output"),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const usageEvents = pgTable(
  "usage_events",
  {
    id: id(),
    workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    agentId: text("agent_id"),
    modelKeyId: text("model_key_id"),
    kind: text("kind").notNull(), // model | tool | fold
    model: text("model"),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    toolCalls: integer("tool_calls").notNull().default(0),
    costMicros: bigint("cost_micros", { mode: "number" }).notNull().default(0), // USD * 1e6, provider list price
    // Managed = paid for by Crewvo (managed model key or managed Composio key). Only managed usage is billed.
    managed: boolean("managed").notNull().default(false),
    credits: doublePrecision("credits").notNull().default(0), // AI credits (1 = $0.001), managed model calls only
    billingWorkspaceId: text("billing_workspace_id"), // whose allowance this counts against
    polarEventSent: boolean("polar_event_sent").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("usage_ws_time").on(t.workspaceId, t.createdAt), index("usage_billing_time").on(t.billingWorkspaceId, t.createdAt)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    actorType: text("actor_type").notNull(), // user | agent | system
    actorId: text("actor_id"),
    action: text("action").notNull(),
    target: text("target"),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index("audit_ws_time").on(t.workspaceId, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type Agent = typeof agents.$inferSelect;
export type Room = typeof rooms.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type MemoryCard = typeof memoryCards.$inferSelect;
export type ModelKey = typeof modelKeys.$inferSelect;
export type Connection = typeof connections.$inferSelect;
export type Approval = typeof approvals.$inferSelect;
export type Workflow = typeof workflows.$inferSelect;
export type WorkflowRun = typeof workflowRuns.$inferSelect;
