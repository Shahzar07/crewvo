/** Shared, client-safe catalog data: providers, models, plans, toolkits. */

export type ProviderId = "openai" | "anthropic" | "google" | "groq" | "openrouter" | "ollama";

export type ModelInfo = {
  id: string;
  label: string;
  /** USD per 1M tokens, list price. Undefined when we do not know it. */
  input?: number;
  output?: number;
  /** Good for memory folding: small and cheap. */
  small?: boolean;
};

export type ProviderInfo = {
  id: ProviderId;
  name: string;
  keyHint: string;
  keyUrl: string;
  needsBaseUrl?: boolean;
  defaultBaseUrl?: string;
  models: ModelInfo[];
};

export const PROVIDERS: ProviderInfo[] = [
  {
    id: "anthropic",
    name: "Anthropic",
    keyHint: "sk-ant-…",
    keyUrl: "https://console.anthropic.com/settings/keys",
    models: [
      { id: "claude-opus-5-5", label: "Claude Opus 5.5", input: 4, output: 20 },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", input: 2, output: 10 },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", input: 0.1, output: 0.5, small: true },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    keyHint: "sk-…",
    keyUrl: "https://platform.openai.com/api-keys",
    models: [
      { id: "gpt-5", label: "GPT-5", input: 1.25, output: 10 },
      { id: "gpt-5-mini", label: "GPT-5 mini", input: 0.25, output: 2, small: true },
    ],
  },
  {
    id: "google",
    name: "Google Gemini",
    keyHint: "AIza…",
    keyUrl: "https://aistudio.google.com/app/apikey",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", input: 1.25, output: 10 },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", input: 0.3, output: 2.5, small: true },
    ],
  },
  {
    id: "groq",
    name: "Groq",
    keyHint: "gsk_…",
    keyUrl: "https://console.groq.com/keys",
    models: [{ id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", input: 0.59, output: 0.79, small: true }],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    keyHint: "sk-or-…",
    keyUrl: "https://openrouter.ai/keys",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    models: [
      { id: "anthropic/claude-sonnet-5-5", label: "Claude Sonnet 5.5 via OpenRouter" },
      { id: "openai/gpt-5-mini", label: "GPT-5 mini via OpenRouter", small: true },
    ],
  },
  {
    id: "ollama",
    name: "Ollama (local)",
    keyHint: "any value",
    keyUrl: "https://ollama.com",
    needsBaseUrl: true,
    defaultBaseUrl: "http://localhost:11434/v1",
    models: [{ id: "llama3.1", label: "Llama 3.1", input: 0, output: 0, small: true }],
  },
];

export function provider(id: string): ProviderInfo | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function modelInfo(providerId: string, model: string): ModelInfo | undefined {
  return provider(providerId)?.models.find((m) => m.id === model);
}

export function costMicros(providerId: string, model: string, inputTokens: number, outputTokens: number): number {
  const m = modelInfo(providerId, model);
  if (!m || m.input === undefined || m.output === undefined) return 0;
  return Math.round(inputTokens * m.input + outputTokens * m.output); // per-1M price × tokens = micro-dollars
}

export type PlanId = "free" | "starter" | "team" | "agency";

export const PLANS: {
  id: PlanId;
  name: string;
  price: number;
  agents: number;
  /** Managed (Crewvo-paid) Composio tool calls included per billing period. */
  toolCalls: number;
  /** AI credits included per period (1 credit = $0.001 of managed model use, at cost + 20%). */
  aiCredits: number;
  /** Paid plans bill tool calls past the allowance at $0.0005 and AI credits at $0.001. Free has a hard cap. */
  metered: boolean;
  /** Agency only: client workspaces that bill to this one. */
  clientWorkspaces: number;
  blurb: string;
  features: string[];
}[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    agents: 3,
    toolCalls: 500,
    aiCredits: 0,
    metered: false,
    clientWorkspaces: 0,
    blurb: "Your own model keys, no card",
    features: ["Unlimited members and rooms", "Folded memory", "Approvals on every send", "Unlimited tool calls with your own Composio key"],
  },
  {
    id: "starter",
    name: "Starter",
    price: 15,
    agents: 10,
    toolCalls: 10_000,
    aiCredits: 0,
    metered: true,
    clientWorkspaces: 0,
    blurb: "For a small team that runs on agents",
    features: ["Everything in Free", "Scheduled workflows", "WhatsApp and Telegram channels", "Pay-as-you-go AI credits, at cost + 20%", "$0.0005 per tool call past 10,000"],
  },
  {
    id: "team",
    name: "Team",
    price: 59,
    agents: 25,
    toolCalls: 50_000,
    aiCredits: 15_000,
    metered: true,
    clientWorkspaces: 0,
    blurb: "Includes $15 of model credits a month",
    features: ["Everything in Starter", "15,000 AI credits included", "Audit log", "Approval routing", "Priority support"],
  },
  {
    id: "agency",
    name: "Agency",
    price: 149,
    agents: 25,
    toolCalls: 50_000,
    aiCredits: 0,
    metered: true,
    clientWorkspaces: 10,
    blurb: "Run up to 10 client workspaces",
    features: ["Everything in Starter", "10 client workspaces, 25 agents each", "50,000 tool calls shared", "Your branding", "Resale billing"],
  },
];

export function plan(id: string) {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export type Toolkit = { slug: string; name: string; category: string };

/** A short list to start from. Any Composio toolkit slug can be connected. */
export const TOOLKITS: Toolkit[] = [
  { slug: "gmail", name: "Gmail", category: "Email" },
  { slug: "outlook", name: "Outlook", category: "Email" },
  { slug: "googlecalendar", name: "Google Calendar", category: "Calendar" },
  { slug: "googledrive", name: "Google Drive", category: "Files" },
  { slug: "googlesheets", name: "Google Sheets", category: "Files" },
  { slug: "notion", name: "Notion", category: "Docs" },
  { slug: "slack", name: "Slack", category: "Chat" },
  { slug: "whatsapp", name: "WhatsApp Business", category: "Chat" },
  { slug: "telegram", name: "Telegram", category: "Chat" },
  { slug: "hubspot", name: "HubSpot", category: "CRM" },
  { slug: "salesforce", name: "Salesforce", category: "CRM" },
  { slug: "linear", name: "Linear", category: "Projects" },
  { slug: "github", name: "GitHub", category: "Projects" },
  { slug: "calendly", name: "Calendly", category: "Calendar" },
  { slug: "stripe", name: "Stripe", category: "Finance" },
  { slug: "quickbooks", name: "QuickBooks", category: "Finance" },
  { slug: "linkedin", name: "LinkedIn", category: "Social" },
  { slug: "twitter", name: "X", category: "Social" },
];

export function toolkitName(slug: string): string {
  return TOOLKITS.find((t) => t.slug === slug)?.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

export const TONES = ["sage", "clay", "slate", "ochre", "plum", "teal"] as const;
export type Tone = (typeof TONES)[number];
