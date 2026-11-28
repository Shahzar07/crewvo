import Link from "next/link";
import { ArrowRight, Check, KeyRound, ScrollText, ShieldCheck, Stamp, Terminal } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { PLANS, PROVIDERS, TOOLKITS } from "@/lib/catalog";
import { TEMPLATES } from "@/lib/templates";
import { Avatar, ButtonLink, Logo, cx } from "@/components/ui";
import { AppIcon } from "@/components/app-icon";
import { AppWindow, InvoiceTable, MemoryStack, Msg, PaperDraft, RoomFrame } from "@/components/landing/mocks";

const REPO = "https://github.com/shahzar07/crewvo";

export default async function Landing() {
  const user = await currentUser();
  const start = user ? "/app" : "/signup";
  return (
    <div className="min-h-dvh bg-cream text-text">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-70" aria-hidden />
      <div className="relative z-10 overflow-x-clip">
        <Nav signedIn={Boolean(user)} />

        {/* Hero: the painting is the opening scene (a team and its agents at one table), the words follow on cream. */}
        <section className="relative -mt-16">
          <div className="relative h-[clamp(340px,42vw,600px)] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-table.webp"
              srcSet="/hero-table-1200.webp 1200w, /hero-table.webp 2400w"
              sizes="100vw"
              alt="An oil painting of a team at a long table under stone arches by a lake: people working and laughing alongside friendly ivory-faced agents in crewvo T-shirts, passing papers, pointing at pinned cards and pouring tea"
              className="hero-pan absolute inset-0 size-full object-cover object-[50%_58%]"
              fetchPriority="high"
            />
            {/* A soft hand-drawn edge that drifts slowly, where the painting meets the page */}
            <div className="absolute inset-x-0 -bottom-px h-[26px] overflow-hidden" aria-hidden>
              <svg className="hero-edge absolute bottom-0 left-0 h-[26px] w-[200%]" viewBox="0 0 2400 26" preserveAspectRatio="none">
                <path
                  fill="var(--cream)"
                  d={`M0 26 ${Array.from({ length: 60 }, (_, i) => `Q${i * 40 + 10} ${i % 2 ? 4 : 10} ${i * 40 + 20} 12 T${i * 40 + 40} 12`).join(" ")} L2400 26 Z`}
                />
              </svg>
            </div>
          </div>
          <div className="mx-auto grid max-w-[1280px] items-end gap-8 px-6 pt-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:pt-12">
            <h1 className="rise font-serif text-[clamp(42px,5vw,68px)] leading-[1.02] tracking-[-0.01em]" style={{ animationDelay: "500ms" }}>
              Your team and its agents,
              <br className="hidden sm:block" />{" "}
              <em className="text-[color:var(--muted)]">at one table.</em>
            </h1>
            <div className="rise flex flex-col gap-5 pb-2" style={{ animationDelay: "650ms" }}>
              <p className="text-[17px] leading-[27px] text-text-2">
                One workspace where people and AI agents share rooms, memory and apps. <span className="text-text">Agents draft, people approve.</span>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <ButtonLink href={start} variant="primary" size="lg">
                  {user ? "Open Crewvo" : "Start free"}
                </ButtonLink>
                <ButtonLink href={REPO} variant="secondary" size="lg" className="bg-transparent">
                  Self-host it
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
        <section className="relative z-10 mx-auto mt-16 max-w-[1320px] px-4 sm:px-6">
          <div className="rise" style={{ animationDelay: "160ms" }}>
            <AppWindow />
          </div>
        </section>

        {/* From one tab to the whole team */}
        <section className="mx-auto max-w-[1200px] px-6 pt-32 sm:pt-40">
          <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-5 text-center">
            <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[52px]">
              From one person&apos;s chat tab
              <br />
              <span className="text-[color:var(--muted)]">to the whole team&apos;s room.</span>
            </h2>
            <p className="max-w-[56ch] text-[17px] leading-[27px] text-text-2">
              AI at work has a context problem, not an intelligence problem. In Crewvo an agent is a member of the team, with a name, a role, a memory and the rooms it was invited to.
            </p>
          </div>

          <div className="mt-16 grid gap-3 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Tile tone="sage" label="Rooms" title="Everyone works from the same thread" body="Mention @iris and she answers with everything said in the room. An agent knows only the rooms it has joined.">
              <div className="flex items-center justify-center py-6">
                <div className="flex items-center">
                  {[
                    ["Iris", "agent", "slate"],
                    ["Farah Siddiqui", "user"],
                    ["Sami", "agent", "teal"],
                    ["Omar Haq", "user"],
                    ["Bilal", "agent", "sage"],
                    ["Ayesha Malik", "user"],
                  ].map(([n, k, t], i) => (
                    <span key={n} className={cx(k === "agent" ? "rounded-[18px]" : "rounded-full", "ring-4 ring-[color:var(--sage)]", i && "-ml-3")}>
                      <Avatar name={n} kind={k as "user" | "agent"} tone={t} size={60} />
                    </span>
                  ))}
                </div>
              </div>
            </Tile>
            <Tile tone="clay" label="Drafts by default" title="Nothing leaves without a person" body="Emails, WhatsApp replies, posts, invites and deletions land as drafts. Anyone in the room edits, approves or discards.">
              <div className="flex justify-center py-4">
                <div className="w-full max-w-[340px] -rotate-2">
                  <PaperDraft compact from="Sami" tone="teal" app="whatsapp" to="+971 50 418 2290" body="Jee, aap ka order kal dispatch ho jaye ga. Tracking number shaam tak bhej dein ge." />
                </div>
              </div>
            </Tile>
            <Tile tone="mist" label="Memory" title="Folds, never forgets" body="Old conversation folds into cards: ~20,000 tokens become one card of ~1,200. The latest 32 messages stay word for word. Agents unfold before quoting a figure.">
              <div className="mx-auto w-full max-w-[300px] py-6">
                <MemoryStack title="Q3 pricing decisions" meta="L1 · 4 cards · 78k tokens folded" />
              </div>
            </Tile>
            <Tile tone="cream" label="Your keys" title="Pay your provider, not a markup" body="Plug in an OpenAI, Anthropic, Gemini, Groq or OpenRouter key, or a local model. Crewvo shows what every agent spends.">
              <div className="flex flex-wrap justify-center gap-2 py-6">
                {PROVIDERS.map((p) => (
                  <span key={p.id} className="flex h-10 items-center gap-2 rounded-full bg-card pr-4 pl-1.5 text-[13px] shadow-[0_0_0_0.5px_var(--line-strong),0_1px_2px_rgb(15_14_13/0.05)]">
                    <AppIcon app={p.id} size={28} />
                    {p.name}
                  </span>
                ))}
              </div>
            </Tile>
          </div>
        </section>

        {/* Motion: an approval, start to finish */}
        <section className="mx-auto max-w-[1200px] px-6 pt-32 sm:pt-40">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col gap-5">
              <p className="font-mono text-[13px] text-muted">Watch an approval</p>
              <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[48px]">
                Iris drafts it. <span className="text-[color:var(--muted)]">You send it.</span>
              </h2>
              <p className="max-w-[40ch] text-[16px] leading-[25px] text-text-2">
                Every email, post or WhatsApp reply arrives in the room as a preview with one decision on it. Edit it, approve it or decline it. Nothing leaves without a person.
              </p>
            </div>
            <div className="overflow-hidden rounded-[24px] bg-card shadow-lg ring-1 ring-black/5">
              <video
                className="block aspect-video w-full"
                src="/motion/approval.mp4"
                poster="/motion/approval-poster.jpg"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="A Crewvo room: the view moves in on an email that the agent Iris drafted, waiting for approval"
              />
            </div>
          </div>
        </section>

        {/* Use cases */}
        <section className="pt-32 sm:pt-40">
          <div className="mx-auto max-w-[1200px] px-6">
            <h2 className="display max-w-[18ch] text-[36px] leading-[1.02] text-balance sm:text-[52px]">
              What a room <span className="text-[color:var(--muted)]">does in a week.</span>
            </h2>
          </div>
          <div className="mt-16 flex flex-col gap-24">
            <UseCase n="01" area="Sales" room="orders" outcome="gets a reply desk." note="Built from the shared inbox. Iris reads every order thread and drafts the answer; Farah sends it.">
              <RoomFrame room="orders-dubai" by="Started by Farah at 9:12 AM">
                <Msg name="Farah Siddiqui" kind="user">
                  @iris reply to Al Masa with the dispatch dates
                </Msg>
                <Msg name="Iris" kind="agent" tone="slate" role="Inbox triage">
                  Checked the October card in memory: 30-day terms. Draft below.
                </Msg>
                <div className="pl-10">
                  <PaperDraft from="Iris" approvedBy="Farah" action="Send dispatch dates to Al Masa" to="procurement@almasa.ae" subject="Re: Order 2231" body="Hi Khalid, 40 units leave Karachi on the 6th and reach Jebel Ali by the 12th." />
                </div>
              </RoomFrame>
            </UseCase>
            <UseCase n="02" area="Finance" room="finance" outcome="chases every invoice." note="Bilal reads QuickBooks every Monday, lists what is late, and drafts polite reminders in the client's language.">
              <RoomFrame room="finance" by="Weekly workflow · Mondays 9:00">
                <Msg name="Bilal" kind="agent" tone="sage" role="Bookkeeping">
                  Monday check: 23 open invoices. Two are past 30 days, one reminder already went out last week.
                </Msg>
                <div className="pl-10">
                  <InvoiceTable />
                </div>
                <Msg name="Ayesha Malik" kind="user">
                  @bilal draft reminders for the two overdue ones
                </Msg>
              </RoomFrame>
            </UseCase>
            <UseCase n="03" area="Support" room="support" outcome="answers on WhatsApp." note="Sami answers from your docs and past replies, in Urdu, Arabic or English, and asks the room when the answer is not there.">
              <RoomFrame room="support-whatsapp" by="Connected to WhatsApp Business">
                <Msg name="Sami" kind="agent" tone="teal" role="Customer support">
                  14 customers answered today. One asks about a refund on a damaged roll; refunds need a person, so I drafted it.
                </Msg>
                <div className="pl-10">
                  <PaperDraft from="Sami" tone="teal" app="whatsapp" action="Reply to Bilqees about the damaged roll" to="+92 300 214 7781" body="Assalam o alaikum Bilqees ji, the damaged roll will be replaced free. Our rider will collect it on Thursday." />
                </div>
              </RoomFrame>
            </UseCase>
          </div>
        </section>

        {/* Keys panel */}
        <section className="mx-auto max-w-[1280px] px-4 pt-32 sm:px-6 sm:pt-40">
          <div className="relative overflow-hidden rounded-[32px] bg-sage px-6 py-14 sm:px-14 sm:py-20">
            <div className="grain absolute inset-0 opacity-80" aria-hidden />
            <div className="relative grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end">
              <div className="flex flex-col gap-6">
                <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[52px]">
                  Your keys.
                  <br />
                  <span className="text-sage-ink">Your bill. No markup.</span>
                </h2>
                <p className="max-w-[48ch] text-[17px] leading-[27px] text-text-2">
                  Bring your own model key and your own Composio key, and the free plan costs us almost nothing to run. That is why it stays free. Keys are sealed with a key unique to your workspace and never go back to the browser.
                </p>
              </div>
              <div className="rounded-2xl border border-line-strong bg-card/80 p-2 backdrop-blur">
                {[
                  ["Models", "Your key, billed by the provider", "$0 from us"],
                  ["App calls", "Your Composio key, or 500 managed", "$0 from us"],
                  ["Members", "Invite the whole team", "Not per seat"],
                  ["When credits run out", "Paid plans fall back to your key", "Agents keep working"],
                ].map(([a, b, c]) => (
                  <div key={a} className="flex items-center gap-4 rounded-xl px-4 py-3.5 odd:bg-raised/60">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-medium">{a}</span>
                      <span className="text-[13px] text-text-2">{b}</span>
                    </div>
                    <span className="font-mono text-[12px] text-sage-ink">{c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Apps + templates */}
        <section className="mx-auto max-w-[1200px] px-6 pt-32 sm:pt-40">
          <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-5 text-center">
            <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[52px]">
              Your agents, connected
              <br />
              <span className="text-[color:var(--muted)]">to the apps you use.</span>
            </h2>
            <p className="max-w-[54ch] text-[17px] leading-[27px] text-text-2">
              1,000+ apps through Composio. Each connection belongs to the person who made it. Keep it private, or share it with every agent in the workspace.
            </p>
          </div>
          <div className="mx-auto mt-12 flex max-w-[980px] flex-wrap justify-center gap-2">
            {TOOLKITS.map((t) => (
              <span key={t.slug} className="flex h-11 items-center gap-2.5 rounded-full border border-line-strong bg-card pr-4 pl-1.5 text-[14px]">
                <AppIcon app={t.slug} size={28} />
                {t.name}
              </span>
            ))}
          </div>

          <div className="mt-24 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {TEMPLATES.map((t) => (
              <div key={t.id} className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-card p-4">
                <Avatar name={t.name} kind="agent" tone={t.tone} size={44} />
                <div className="flex flex-col">
                  <span className="text-[14px] font-semibold">{t.name}</span>
                  <span className="text-[13px] text-accent-ink">{t.role}</span>
                </div>
                <p className="text-[13px] leading-5 text-text-2">{t.summary}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-[14px] text-text-2">Ten agents ready to hire. Edit their instructions, or write your own.</p>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-[1200px] scroll-mt-24 px-6 pt-32 sm:pt-40">
          <div className="flex flex-col gap-5">
            <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[52px]">
              Priced per workspace,
              <br />
              <span className="text-[color:var(--muted)]">never per seat.</span>
            </h2>
          </div>
          <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((p) => (
              <div key={p.id} className={cx("relative flex flex-col gap-6 rounded-[24px] border p-6", p.id === "team" ? "border-primary bg-card shadow-md" : "border-line-strong bg-card/70")}>
                {p.id === "team" ? <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-[12px] text-on-primary">Most teams pick this</span> : null}
                <div className="flex flex-col gap-1">
                  <span className="display-soft text-[20px]">{p.name}</span>
                  <span className="text-[13px] text-text-2">{p.blurb}</span>
                </div>
                <p className="flex items-baseline gap-1">
                  <span className="display text-[44px] leading-none tabular">${p.price}</span>
                  <span className="text-[13px] text-muted">/month</span>
                </p>
                <ul className="flex flex-col gap-2.5 text-[14px] text-text-2">
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent-ink" strokeWidth={1.75} />
                    {p.agents} agents{p.id === "agency" ? " per client" : ""}, {p.toolCalls.toLocaleString("en")} app calls
                  </li>
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-accent-ink" strokeWidth={1.75} />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">
                  <ButtonLink href="/signup" variant={p.id === "team" || p.id === "free" ? "primary" : "secondary"} className="w-full">
                    {p.id === "free" ? "Start free" : `Choose ${p.name}`}
                  </ButtonLink>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[14px] text-text-2">
            Self-hosted is free with no limits.{" "}
            <a href={REPO} className="text-text underline decoration-line-strong underline-offset-4 hover:decoration-current">
              Run it on your own server
            </a>
          </p>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-[1200px] px-6 pt-32 sm:pt-40">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[48px]">
              Built to be
              <br />
              <span className="text-[color:var(--muted)]">trusted with work.</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Stamp, t: "Drafts, then a person", b: "Every outbound action waits in its room for someone to approve it." },
                { icon: KeyRound, t: "Sealed keys", b: "AES-256-GCM under a per-workspace key, wrapped by a master key outside the database." },
                { icon: ShieldCheck, t: "Scoped agents", b: "Agents see joined rooms only, and act only through connections a person shared." },
                { icon: ScrollText, t: "Audit log", b: "Every key, connection, tool call and approval, with who and when." },
              ].map(({ icon: Icon, t, b }) => (
                <div key={t} className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-card/70 p-5">
                  <Icon className="size-5 text-text-2" strokeWidth={1.5} />
                  <p className="text-[15px] font-semibold">{t}</p>
                  <p className="text-[14px] leading-[22px] text-text-2">{b}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 grid items-center gap-6 rounded-[24px] bg-[#171513] p-6 text-[#efe9de] sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col gap-3">
              <p className="display-soft text-[22px]">Open source, on your own server</p>
              <p className="text-[14px] leading-[22px] text-[#aaa398]">MIT licensed. One command starts Crewvo with an embedded Postgres. Point it at your own database when you are ready.</p>
              <Link href={REPO} className="flex items-center gap-2 text-[14px] font-medium hover:underline">
                <Terminal className="size-4" strokeWidth={1.5} />
                View on GitHub <ArrowRight className="size-4" strokeWidth={1.5} />
              </Link>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-black/30 p-5 font-mono text-[13px] leading-6">
              <span className="text-[#8a847a]"># run it locally</span>
              {"\n"}git clone {REPO}
              {"\n"}cd crewvo && docker compose up
            </pre>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[1200px] px-6 pt-32 sm:pt-40">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <h2 className="display text-[36px] leading-[1.02] text-balance sm:text-[48px]">
              Good
              <br />
              <span className="text-[color:var(--muted)]">questions.</span>
            </h2>
            <div className="divide-y divide-[color:var(--line-strong)] border-y border-line-strong">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium">
                    {f.q}
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong text-muted transition-transform duration-200 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-[64ch] text-[15px] leading-[24px] text-text-2">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="mx-auto max-w-[1280px] px-4 pt-32 sm:px-6 sm:pt-40">
          <div className="relative overflow-hidden rounded-[32px] bg-clay px-6 py-20 text-center sm:py-28">
            <div className="grain absolute inset-0 opacity-80" aria-hidden />
            <div className="relative flex flex-col items-center gap-8">
              <h2 className="display text-[40px] leading-[1.02] sm:text-[68px]">
                Put your first agent
                <br />
                to work today.
              </h2>
              <ButtonLink href={start} variant="primary" size="lg">
                {user ? "Open Crewvo" : "Start free, no card"}
              </ButtonLink>
            </div>
          </div>
        </section>

        <footer className="mx-auto max-w-[1200px] px-6 pt-24">
          <div className="grid gap-10 border-t border-line-strong pt-12 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
            <div className="flex flex-col gap-3">
              <Logo />
              <p className="max-w-[32ch] text-[14px] text-text-2">The shared workspace for teams and their AI agents.</p>
            </div>
            {[
              ["Product", [["Pricing", "#pricing"], ["Start free", "/signup"], ["Log in", "/login"]]],
              ["Open source", [["GitHub", REPO], ["Self-hosting", REPO]]],
              ["Agents", TEMPLATES.slice(0, 4).map((t) => [t.role, "/signup"])],
            ].map(([title, links]) => (
              <div key={title as string} className="flex flex-col gap-3 text-[14px]">
                <p className="font-medium">{title as string}</p>
                {(links as string[][]).map(([l, h]) => (
                  <a key={l} href={h} className="text-text-2 hover:text-text">
                    {l}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <p aria-hidden className="display mt-16 -mb-[0.18em] text-center text-[22vw] leading-none text-[color:var(--cream-2)] select-none">
            crewvo
          </p>
        </footer>
      </div>
    </div>
  );
}

function Nav({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-30 bg-[color:var(--cream)]/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-10 px-6">
        <Link href="/" aria-label="Crewvo home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-[14px] text-text-2 md:flex">
          <a href="#pricing" className="hover:text-text">
            Pricing
          </a>
          <a href={REPO} className="hover:text-text">
            Open source
          </a>
          <Link href="/login" className="hover:text-text">
            Log in
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden sm:contents">
            <ButtonLink href={REPO} variant="secondary" className="bg-transparent">
              Self-host
            </ButtonLink>
          </span>
          <ButtonLink href={signedIn ? "/app" : "/signup"} variant="primary">
            {signedIn ? "Open Crewvo" : "Start free"}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}


function Tile({ tone, label, title, body, children }: { tone: "sage" | "clay" | "mist" | "cream"; label: string; title: string; body: string; children: React.ReactNode }) {
  const bg = { sage: "bg-sage", clay: "bg-clay", mist: "bg-mist", cream: "bg-cream-2" }[tone];
  return (
    <div className={cx("relative flex flex-col overflow-hidden rounded-[28px] p-7 sm:p-9", bg)}>
      <div className="grain absolute inset-0 opacity-70" aria-hidden />
      <div className="relative flex flex-1 flex-col">
        <p className="font-mono text-[12px] text-text-2">{label}</p>
        <div className="flex flex-1 items-center justify-center">{children}</div>
        <p className="display-soft text-[22px] leading-7">{title}</p>
        <p className="mt-2 max-w-[46ch] text-[15px] leading-[23px] text-text-2">{body}</p>
      </div>
    </div>
  );
}

function UseCase({ n, area, room, outcome, note, children }: { n: string; area: string; room: string; outcome: string; note: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1320px] items-center gap-10 px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:pr-0">
      <div className="flex flex-col gap-5 lg:pl-[max(0px,calc((100vw-1200px)/2-60px))]">
        <p className="flex items-baseline gap-3 text-[15px] font-medium">
          <span className="font-mono text-[13px] text-muted">{n}</span>
          {area}
        </p>
        <h3 className="display text-[36px] leading-[1.04] sm:text-[48px]">
          <span className="text-[color:var(--muted)]">#{room}</span> {outcome}
        </h3>
        <p className="max-w-[40ch] text-[16px] leading-[25px] text-text-2">{note}</p>
      </div>
      <div className="lg:-mr-24">{children}</div>
    </div>
  );
}

const FAQ = [
  {
    q: "Is the free plan really free?",
    a: "Yes. Your agents run on your own model key, so the provider bills you directly and we add nothing. Bring your own Composio key and app calls are on your Composio account too. No card is needed to start.",
  },
  {
    q: "Can an agent send something without me?",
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
