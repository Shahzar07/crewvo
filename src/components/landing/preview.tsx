import { Check, Hash, Layers, Lock, PenLine, Stamp, X } from "lucide-react";
import { Avatar, LogoMark } from "../ui";

/** A static, faithful picture of the app: a room where an agent's email waits on paper for a person. */
export function ProductPreview() {
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-bg shadow-lg ring-1 ring-black/5" style={{ boxShadow: "var(--shadow-lg)" }}>
      <div className="flex h-10 items-center gap-2 border-b border-line bg-sidebar px-4">
        <span className="size-2.5 rounded-full bg-[color:var(--raised-2)]" />
        <span className="size-2.5 rounded-full bg-[color:var(--raised-2)]" />
        <span className="size-2.5 rounded-full bg-[color:var(--raised-2)]" />
        <span className="ml-4 font-mono text-[11px] text-muted">crewvo.app/w/noorani/orders-dubai</span>
      </div>
      <div className="grid md:grid-cols-[216px_minmax(0,1fr)] lg:grid-cols-[216px_minmax(0,1fr)_260px]">
        <aside className="hidden flex-col gap-1 border-r border-line bg-sidebar p-3 md:flex">
          <div className="mb-3 flex items-center gap-2 px-2 py-1.5">
            <span className="flex size-6 items-center justify-center rounded-md bg-card ring-1 ring-line">
              <LogoMark size={14} />
            </span>
            <span className="text-[13px] font-medium">Noorani Textiles</span>
          </div>
          <Row icon={<Stamp className="size-3.5" strokeWidth={1.5} />} label="Approvals" count="1" />
          <p className="mt-4 mb-1 px-2 text-[11px] text-muted">Rooms</p>
          <Row icon={<Hash className="size-3.5" strokeWidth={1.5} />} label="general" />
          <Row icon={<Hash className="size-3.5" strokeWidth={1.5} />} label="orders-dubai" active />
          <Row icon={<Hash className="size-3.5" strokeWidth={1.5} />} label="support-whatsapp" />
          <Row icon={<Lock className="size-3.5" strokeWidth={1.5} />} label="finance" />
        </aside>

        <div className="flex min-w-0 flex-col">
          <div className="flex h-11 items-center gap-2 border-b border-line px-5">
            <Hash className="size-3.5 text-muted" strokeWidth={1.5} />
            <span className="text-[13px] font-medium">orders-dubai</span>
            <span className="hidden truncate text-[12px] text-muted sm:inline">Wholesale orders shipping to the UAE</span>
          </div>
          <div className="flex flex-col gap-4 px-5 py-5">
            <Msg name="Farah Siddiqui" kind="user" time="10:42">
              <span className="rounded-[4px] bg-accent-soft px-1 text-accent-ink">@iris</span> anything from Al Masa about the Dubai order? They wanted dates.
            </Msg>
            <Msg name="Iris" kind="agent" tone="slate" role="Inbox triage" time="10:42">
              Yes, two emails since yesterday. They confirmed 40 units of the cotton lawn and need delivery by the 14th. Terms stay at 30 days, as on the October order.
              <span className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-muted">
                <Layers className="size-3" strokeWidth={1.5} />
                checked memory card “October orders, Al Masa”
              </span>
            </Msg>
            <div className="flex gap-3">
              <Avatar name="Iris" kind="agent" tone="slate" size={28} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="font-medium">Iris</span>
                  <span className="font-mono text-[11px] text-muted">10:43</span>
                </div>
                <PaperDraft />
              </div>
            </div>
          </div>
        </div>

        <aside className="hidden flex-col gap-4 border-l border-line bg-sidebar p-4 lg:flex">
          <p className="text-[11px] font-medium text-muted">In this room</p>
          <Member name="Iris" role="Inbox triage" tone="slate" />
          <Member name="Bilal" role="Bookkeeping" tone="sage" />
          <Member name="Farah Siddiqui" role="Sales lead" />
          <p className="mt-2 text-[11px] font-medium text-muted">Memory</p>
          <div className="relative">
            <div className="absolute inset-x-2 -bottom-1.5 h-3 rounded-lg border border-line bg-card" />
            <div className="relative flex flex-col gap-1 rounded-lg border border-line bg-card p-3">
              <span className="text-[12px] font-medium">October orders, Al Masa</span>
              <span className="font-mono text-[10px] text-muted">18.4k tokens folded · 4 cards</span>
            </div>
          </div>
          <div className="flex flex-col gap-1 rounded-lg border border-line bg-card p-3">
            <span className="text-[12px] font-medium">Shipping via Jebel Ali</span>
            <span className="font-mono text-[10px] text-muted">20.1k tokens folded</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PaperDraft() {
  return (
    <div className="mt-1 max-w-[520px] overflow-hidden rounded-xl paper shadow-md ring-1 ring-black/5">
      <div className="h-1 bg-paper-head" />
      <div className="flex flex-col gap-3 px-5 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] text-[#6b6458]">Draft from Iris</span>
          <span className="font-mono text-[11px] text-[#6b6458]">Waiting for approval</span>
        </div>
        <dl className="grid grid-cols-[56px_minmax(0,1fr)] text-[13px] leading-6">
          <dt className="text-[#6b6458]">To</dt>
          <dd className="truncate">procurement@almasa.ae</dd>
          <dt className="text-[#6b6458]">Subject</dt>
          <dd className="truncate">Re: Order 2231, 40 units of cotton lawn</dd>
        </dl>
        <p className="ruled text-[14px] leading-6">
          Hi Khalid, confirmed: 40 units ship from Karachi on the 6th and reach Jebel Ali by the 12th, ahead of your date. Invoice to follow on 30-day terms. I will send tracking once it is booked.
        </p>
        <div className="flex items-center gap-2 border-t border-black/10 pt-3">
          <span className="inline-flex h-8 items-center gap-2 rounded-lg bg-accent px-3 text-[13px] font-medium text-on-accent">
            <Check className="size-4" strokeWidth={1.5} />
            Approve and send
          </span>
          <span className="inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-[#4a453d]">
            <PenLine className="size-4" strokeWidth={1.5} />
            Edit
          </span>
          <span className="ml-auto inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-[#4a453d]">
            <X className="size-4" strokeWidth={1.5} />
            Discard
          </span>
        </div>
      </div>
    </div>
  );
}

function Row({ icon, label, active, count }: { icon: React.ReactNode; label: string; active?: boolean; count?: string }) {
  return (
    <div className={`flex h-7 items-center gap-2 rounded-md px-2 text-[12px] ${active ? "bg-card text-text shadow-sm ring-1 ring-line" : "text-text-2"}`}>
      <span className="text-muted">{icon}</span>
      <span className="flex-1">{label}</span>
      {count ? <span className="rounded bg-accent px-1.5 font-mono text-[10px] text-on-accent">{count}</span> : null}
    </div>
  );
}

function Msg({ name, kind, tone, role, time, children }: { name: string; kind: "user" | "agent"; tone?: string; role?: string; time: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Avatar name={name} kind={kind} tone={tone} size={28} />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-baseline gap-2 text-[13px]">
          <span className="font-medium">{name}</span>
          {role ? <span className="text-muted">{role}</span> : null}
          <span className="font-mono text-[11px] text-muted">{time}</span>
        </div>
        <div className="text-[14px] leading-[22px]">{children}</div>
      </div>
    </div>
  );
}

function Member({ name, role, tone }: { name: string; role: string; tone?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} kind={tone ? "agent" : "user"} tone={tone} size={24} />
      <div className="flex flex-col">
        <span className="text-[12px] leading-4">{name}</span>
        <span className="text-[11px] leading-4 text-muted">{role}</span>
      </div>
    </div>
  );
}
