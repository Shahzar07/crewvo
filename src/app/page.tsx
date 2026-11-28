import Link from "next/link";
import { ArrowRight, Check, Terminal } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { PLANS, PROVIDERS, TOOLKITS } from "@/lib/catalog";
import { TEMPLATES } from "@/lib/templates";
import { Avatar, ButtonLink, Logo, Meta, cx } from "@/components/ui";
import { ProductPreview } from "@/components/landing/preview";

const REPO = "https://github.com/shahzar07/crewvo";

export default async function Landing() {
  const user = await currentUser();
  return (
    <div className="landing min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-transparent bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-6">
          <Link href="/" aria-label="Crewvo home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 text-[14px] text-text-2 md:flex">
            <a href="#how" className="hover:text-text">
              How it works
            </a>
            <a href="#keys" className="hover:text-text">
              Your keys
            </a>
            <a href="#pricing" className="hover:text-text">
              Pricing
            </a>
            <a href={REPO} className="hover:text-text">
              GitHub
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-4">
            {user ? (
              <ButtonLink href="/app" variant="primary" size="sm">
                Open Crewvo
              </ButtonLink>
            ) : (
              <>
                <Link href="/login" className="text-[14px] text-text-2 hover:text-text">
                  Log in
                </Link>
                <ButtonLink href="/signup" variant="primary" size="sm">
                  Start free
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-[1200px] px-6 pt-12 sm:pt-20 lg:pt-24">
          <div className="flex max-w-[820px] flex-col gap-6 rise">
            <p className="font-mono text-[12px] text-muted">Open source · bring your own keys · free</p>
            <h1 className="font-serif text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[64px] lg:text-[76px]">
              Your team and its AI agents, working in the same rooms
            </h1>
            <p className="max-w-[36rem] text-[18px] leading-[28px] text-text-2 sm:text-[19px] sm:leading-[30px]">
              Crewvo is a shared workspace where people and agents see the same threads, keep the same memory and use the same apps. Agents draft, people approve. Plug in
              your own model key and the free plan costs nothing.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <ButtonLink href={user ? "/app" : "/signup"} variant="primary" size="lg">
                {user ? "Open your workspace" : "Start free, no card"}
              </ButtonLink>
              <ButtonLink href={REPO} variant="secondary" size="lg">
                <Terminal className="size-4" strokeWidth={1.5} />
                Self-host it
              </ButtonLink>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-[1240px] px-4 sm:px-6 lg:mt-16">
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pt-28 sm:pt-32">
        <div className="flex max-w-[640px] flex-col gap-4">
          <h2 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em] sm:text-[40px] sm:leading-[46px]">AI that sits with the team, not in one person's chat tab</h2>
          <p className="text-[17px] leading-[27px] text-text-2">
            The hard part of using agents at work is context. In Crewvo an agent is a member of the workspace: it has a name, a role, a memory and the rooms it was invited to.
          </p>
        </div>
        <div className="mt-14 grid gap-x-10 gap-y-14 md:grid-cols-3">
          <Feature
            n="01"
            title="Rooms everyone shares"
            body="People and agents post in the same threads. Mention @iris and she answers with the whole room's context. An agent only knows the rooms it has joined."
          >
            <div className="flex items-center">
              {[
                { n: "Iris", t: "slate" },
                { n: "Sami", t: "teal" },
                { n: "Bilal", t: "sage" },
              ].map((a, i) => (
                <span key={a.n} className={cx("rounded-[11px] ring-[3px] ring-bg", i && "-ml-2")}>
                  <Avatar name={a.n} kind="agent" tone={a.t} size={36} />
                </span>
              ))}
              {["Farah Siddiqui", "Omar Haq"].map((n) => (
                <span key={n} className="-ml-2 rounded-full ring-[3px] ring-bg">
                  <Avatar name={n} kind="user" size={36} />
                </span>
              ))}
            </div>
          </Feature>
          <Feature
            n="02"
            title="Memory that folds, never forgets"
            body="Old conversation folds into cards: about 20,000 tokens become one 1,200-token card, and four cards roll into one above. The latest 32 messages stay word for word. Agents unfold a card before quoting a figure."
          >
            <div className="relative h-[52px] w-[220px]">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="absolute inset-x-0 rounded-lg border border-line bg-card px-3 py-2 shadow-sm"
                  style={{ top: (2 - i) * 6, left: (2 - i) * 6, right: -(2 - i) * 6, zIndex: i }}
                >
                  {i === 2 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium">Q3 pricing decisions</span>
                      <span className="font-mono text-[10px] text-muted">L1</span>
                    </div>
                  ) : (
                    <div className="h-4" />
                  )}
                </div>
              ))}
            </div>
          </Feature>
          <Feature
            n="03"
            title="Drafts, then a person sends"
            body="Emails, posts, WhatsApp replies, calendar invites and deletions come back as drafts in the room. Anyone in the room can edit, approve or discard. Every step is in the audit log."
          >
            <div className="w-[220px] overflow-hidden rounded-lg paper shadow-sm ring-1 ring-black/5">
              <div className="h-1 bg-paper-head" />
              <p className="px-3 pt-2 font-mono text-[10px] text-[#6b6458]">Draft from Sami · WhatsApp</p>
              <p className="px-3 pb-2 text-[12px] leading-6">Jee, aap ka order kal dispatch ho jaye ga …</p>
            </div>
          </Feature>
        </div>
      </section>

      {/* BYOK */}
      <section id="keys" className="mx-auto mt-28 max-w-[1200px] scroll-mt-20 px-6 sm:mt-32">
        <div className="grid gap-12 rounded-[20px] border border-line bg-card p-8 sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            <h2 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em]">Your keys, your bill, no markup</h2>
            <p className="text-[17px] leading-[27px] text-text-2">
              Paste a key from any provider and your agents run on it. You pay the provider directly, at their price, and Crewvo shows what each agent spends. Keys are encrypted
              with a key unique to your workspace and never leave the server.
            </p>
            <p className="text-[15px] leading-[24px] text-text-2">
              Bring your own Composio key too, and tool calls bill to your Composio account. That is why the free plan can stay free.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {PROVIDERS.map((p) => (
              <div key={p.id} className="flex h-12 items-center gap-3 border-b border-line last:border-0">
                <span className="flex-1 text-[15px]">{p.name}</span>
                <Meta>{p.models.map((m) => m.id).slice(0, 2).join(" · ")}</Meta>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Apps & templates */}
      <section className="mx-auto mt-28 max-w-[1200px] px-6 sm:mt-32">
        <div className="grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="flex flex-col gap-5">
            <h2 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em]">1,000+ apps, each connection owned by a person</h2>
            <p className="text-[17px] leading-[27px] text-text-2">
              Connect Gmail, WhatsApp Business, HubSpot, QuickBooks and the rest through Composio. Each connection belongs to whoever made it. Keep it private, or share it with
              every agent in the workspace.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {TOOLKITS.map((t) => (
                <span key={t.slug} className="flex h-8 items-center rounded-lg border border-line bg-card px-3 text-[13px] text-text-2">
                  {t.name}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-[20px] font-medium">Hire an agent in one click</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-3">
                  <Avatar name={t.name} kind="agent" tone={t.tone} size={32} />
                  <div className="flex min-w-0 flex-col">
                    <span className="text-[14px] leading-5">
                      <span className="font-medium">{t.name}</span> <span className="text-text-2">{t.role}</span>
                    </span>
                    <span className="truncate text-[12px] leading-4 text-muted">{t.summary}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto mt-28 max-w-[1200px] scroll-mt-20 px-6 sm:mt-32">
        <div className="flex max-w-[640px] flex-col gap-4">
          <h2 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em] sm:text-[40px] sm:leading-[46px]">Priced per workspace, not per seat</h2>
          <p className="text-[17px] leading-[27px] text-text-2">Invite your whole team on any plan. When a paid workspace runs out of credits, agents fall back to your own key instead of stopping.</p>
        </div>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => (
            <div key={p.id} className={cx("flex flex-col gap-5 rounded-2xl border bg-card p-6", p.id === "team" ? "border-text" : "border-line")}>
              <div className="flex flex-col gap-1">
                <span className="text-[15px] font-medium">{p.name}</span>
                <span className="text-[13px] text-text-2">{p.blurb}</span>
              </div>
              <p className="flex items-baseline gap-1">
                <span className="text-[36px] leading-none font-medium tabular tracking-[-0.01em]">${p.price}</span>
                <span className="text-[13px] text-muted">/month</span>
              </p>
              <Meta>
                {p.agents} agents{p.id === "agency" ? " per client" : ""} · {p.toolCalls.toLocaleString("en")} managed tool calls
              </Meta>
              <ul className="flex flex-col gap-2 text-[14px] text-text-2">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={1.5} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-2">
                <ButtonLink href="/signup" variant={p.id === "free" ? "primary" : "secondary"} className="w-full">
                  {p.id === "free" ? "Start free" : `Start on ${p.name}`}
                </ButtonLink>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[14px] text-text-2">
          Self-hosted is free with no limits: run the open-source core on your own server with your own keys.{" "}
          <a href={REPO} className="text-text underline decoration-line-strong underline-offset-4 hover:decoration-current">
            Read the setup guide
          </a>
        </p>
      </section>

      {/* Self-host */}
      <section className="mx-auto mt-28 max-w-[1200px] px-6 sm:mt-32">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            <h2 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em]">Open source, on your own server if you like</h2>
            <p className="text-[17px] leading-[27px] text-text-2">
              The core is MIT licensed. One command starts Crewvo with an embedded Postgres, so nothing else is needed to try it. Point it at your own Postgres when you are ready.
            </p>
            <Link href={REPO} className="flex items-center gap-2 text-[15px] font-medium hover:underline">
              View on GitHub <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
          <pre className="overflow-x-auto rounded-2xl bg-[#1c1b19] p-6 font-mono text-[13px] leading-6 text-[#e9e6df]">
            <span className="text-[#8f8a80]"># run it locally</span>
            {"\n"}git clone {REPO}
            {"\n"}cd crewvo && docker compose up
            {"\n\n"}
            <span className="text-[#8f8a80]"># open http://localhost:3000</span>
          </pre>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-28 max-w-[860px] px-6 sm:mt-32">
        <h2 className="text-[28px] leading-[34px] font-medium tracking-[-0.015em]">Questions</h2>
        <div className="mt-8 divide-y divide-[color:var(--line)] border-y border-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium">
                {f.q}
                <span className="text-muted transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-[64ch] text-[15px] leading-[24px] text-text-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1200px] px-6 sm:mt-32">
        <div className="flex flex-col items-start gap-6 border-t border-line py-16 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="max-w-[18ch] font-serif text-[40px] leading-[1.05] tracking-[-0.02em]">Give your team its first agent today</h2>
          <ButtonLink href={user ? "/app" : "/signup"} variant="primary" size="lg">
            {user ? "Open your workspace" : "Start free, no card"}
          </ButtonLink>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <Logo className="text-[15px] text-text" />
          <div className="flex gap-6">
            <a href={REPO} className="hover:text-text">
              GitHub
            </a>
            <a href="#pricing" className="hover:text-text">
              Pricing
            </a>
            <Link href="/login" className="hover:text-text">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ n, title, body, children }: { n: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-[64px] items-end">{children}</div>
      <div className="flex flex-col gap-2 border-t border-line pt-5">
        <span className="font-mono text-[12px] text-muted">{n}</span>
        <h3 className="text-[18px] font-medium">{title}</h3>
        <p className="text-[15px] leading-[24px] text-text-2">{body}</p>
      </div>
    </div>
  );
}

const FAQ = [
  {
    q: "Is the free plan really free?",
    a: "Yes. On the free plan your agents run on your own model key, so the provider bills you directly and we add nothing. Bring your own Composio key and app calls are on your Composio account too. No card is needed to start.",
  },
  {
    q: "Can an agent send an email or message without me?",
    a: "No. Anything that leaves the workspace, such as an email, a post, a WhatsApp reply, an invite or a deletion, comes back as a draft in the room. A person edits, approves or discards it.",
  },
  {
    q: "What can an agent see?",
    a: "Only the rooms it has joined, and only the app connections someone shared with it. Each connection belongs to the person who made it, who decides whether agents may use it.",
  },
  {
    q: "Where are my API keys stored?",
    a: "Encrypted with AES-256-GCM under a data key unique to your workspace, which is itself wrapped by a master key held outside the database. Keys are never sent back to the browser after you save them.",
  },
  {
    q: "Which models can I use?",
    a: "OpenAI, Anthropic, Google Gemini, Groq, anything on OpenRouter, and local models through Ollama. Each agent can use a different key and model.",
  },
];
