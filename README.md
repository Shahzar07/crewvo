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

| Variable | What it does |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Empty means the embedded database in `./.data` |
| `CREWVO_MASTER_KEY` | 32 random bytes, base64. Wraps every workspace's data key. Required with an external database. Without it, a key is generated in `./.data/master.key` |
| `APP_URL` | Public URL, used for invite links |
| `COMPOSIO_API_KEY` | Optional managed Composio key. Workspaces can bring their own in Keys |
| `CREWVO_FOLD_TOKENS` | Tokens of old messages per memory card (default 20000) |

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

Billing checkout (plans are enforced, but upgrading is not wired to a payment provider), WhatsApp and Telegram as room channels, SSO, custom in-room apps, bringing Claude Code or Codex in as room members, and native mobile apps.
