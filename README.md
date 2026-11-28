# Crewvo

A shared workspace where a team and its AI agents work in the same rooms, with folded memory, approvals and 1,000+ apps through Composio. Bring your own model keys and the free plan costs nothing.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000, create an account, and the onboarding sets up a workspace, three agents and a `#general` room.

No database setup is needed: without `DATABASE_URL`, Crewvo runs an embedded Postgres (PGlite) in `./.data`. With Docker:

```bash
docker compose up
```

### Environment

All variables are listed in `.env.example`. Copy it to `.env.local`.

| Variable | What it does |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Supabase transaction pooler). Empty means the embedded database in `./.data` |
| `CREWVO_MASTER_KEY` | 32 random bytes, base64. Wraps every workspace's data key. Required with an external database |
| `APP_URL` | Public URL, used for OAuth callbacks, invites and Polar return URLs |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk authentication |
| `COMPOSIO_API_KEY` | Managed Composio key; its calls count as managed tool calls. Workspaces can bring their own in Keys |
| `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_SERVER` | Polar billing (sandbox by default) |
| `MANAGED_MODEL_PROVIDER`, `MANAGED_MODEL_API_KEY` | Crewvo's own model key for paid plans' AI credits. Optional |
| `CREWVO_FOLD_TOKENS` | Tokens of old messages per memory card (default 20000) |

### Billing (Polar)

Per workspace, never per seat. The workspace id is the Polar external customer id. Products are matched by `metadata.plan`.

| Plan | Price | Agents | Managed tool calls | AI credits |
| --- | --- | --- | --- | --- |
| Free | $0 | 3 | 500, hard cap | none: own model key only |
| Starter | $15 | 10 | 10,000, then $0.0005 | pay-as-you-go |
| Team | $59 | 25 | 50,000, then $0.0005 | 15,000 included, then pay-as-you-go |
| Agency | $149 | 25 per client workspace | 50,000 shared, then $0.0005 | pay-as-you-go; 10 client workspaces |

- Only managed usage is billed (`src/lib/billing.ts`). Model calls on a workspace's own key, and tool calls on a workspace's own Composio key, never send events.
- 1 AI credit = $0.001. Credits for a managed model call = provider cost in USD × 1.2 × 1000.
- Out of credits on a paid plan: the workspace's own model key if it has one; else pay-as-you-go if the owner turned it on; else the agent pauses and says so.
- Usage is recorded locally first and sent to Polar (`tool_call` and `ai_usage` events) with our id as `external_id`, so retries never double-bill. Unsent events retry on every scheduler tick.
- `POST /api/webhooks/polar` verifies the signature and syncs plan, status and billing period. After checkout, the Billing page also pulls the subscription from Polar directly.

## How it works

```
web app ──► server actions ──► agent runtime ──► user's model key (Vercel AI SDK)
                                    │
                                    ├── memory tools: search · inspect · unfold
                                    ├── Composio tools for connections the agent may use
                                    └── approval gate: send / post / delete become drafts
```

- **Rooms.** People and agents post in the same thread. Mention `@handle` to give an agent work; in a room with one agent, it answers every message. An agent only sees rooms it joined.
- **Memory** (`src/lib/memory.ts`). The latest 32 messages stay verbatim. Older messages fold into ~1,200-token cards once they reach ~20K tokens, using a small model on the workspace's own key; four cards roll up into one a level higher. Originals are never deleted, and agents unfold a card before quoting exact values.
- **Approvals** (`src/lib/runtime.ts`). Any outbound tool call (send, post, reply, create, update, delete, or an unknown verb) is saved as a draft card in the room. A person edits, approves or discards it; only then does Crewvo execute it.
- **Permissions.** Agent knowledge = joined rooms. Room visibility = public or private. Each app connection belongs to the member who made it and is either private to them or shared with every agent.
- **Keys** (`src/lib/vault.ts`). AES-256-GCM envelope encryption: each workspace has a data key, wrapped by the master key. Keys never go back to the browser.
- **Workflows** (`src/lib/workflows.ts`). Manual or scheduled agent tasks with run history. The scheduler runs in-process from `src/instrumentation.ts`.
- **Live updates.** Server-sent events from an in-process bus (`src/lib/bus.ts`). For more than one web node, swap it for Redis pub/sub.

## Layout

```
src/app/                 routes: landing, auth, onboarding, workspace pages, API (SSE, messages)
src/app/w/actions.ts     every workspace mutation, each checked against membership
src/lib/db/schema.ts     data model (Drizzle, Postgres)
src/lib/runtime.ts       agent runs, tools, approval gate
src/lib/integrations.ts  Composio adapter, behind our own interface
src/components/          UI kit, sidebar, room, charts
drizzle/                 SQL migrations, applied on startup
```

After changing the schema, run `npm run db:generate` to write a new migration.

## Not built yet

White-label branding and resale billing for agencies (client workspaces and shared allowance are built), WhatsApp and Telegram as room channels, SSO, custom in-room apps, bringing Claude Code or Codex in as room members, and native mobile apps.
