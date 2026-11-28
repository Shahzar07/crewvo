import { ArrowUp, AtSign, Bot, Check, Hash, House, Lock, MessagesSquare, Plug, Search, Stamp, Workflow } from "lucide-react";
import { Avatar, LogoMark, cx } from "../ui";
import { AppIcon } from "../app-icon";

/* Static, faithful pictures of the product with plausible data. Nothing here is interactive. */

function Bubble({ children }: { children: React.ReactNode }) {
  return <div className="max-w-[460px] rounded-2xl rounded-tl-md bg-raised px-3.5 py-2 text-[13px] leading-[20px]">{children}</div>;
}

export function Msg({
  name,
  kind,
  tone,
  role,
  children,
  size = 30,
}: {
  name: string;
  kind: "user" | "agent";
  tone?: string;
  role?: string;
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <div className="flex gap-2.5">
      <Avatar name={name} kind={kind} tone={tone} size={size} />
      <div className="flex min-w-0 flex-col items-start gap-1">
        <div className="flex items-baseline gap-2 text-[12px]">
          <span className="font-semibold">{name}</span>
          {role ? (
            <span className="inline-flex items-center gap-1 text-accent-ink">
              {role} <Bot className="size-3" strokeWidth={1.5} />
            </span>
          ) : null}
        </div>
        {typeof children === "string" ? <Bubble>{children}</Bubble> : children}
      </div>
    </div>
  );
}

/** Static version of the product's draft: the message preview, then the approval bar. */
export function PaperDraft({
  from,
  tone = "slate",
  to,
  subject,
  body,
  app = "gmail",
  action,
  approvedBy,
  compact,
}: {
  from: string;
  tone?: string;
  to: string;
  subject?: string;
  body: string;
  app?: string;
  action?: string;
  approvedBy?: string;
  compact?: boolean;
  channel?: string;
}) {
  return (
    <div className="flex w-full max-w-[480px] flex-col gap-2 text-left">
      <div className="overflow-hidden rounded-[16px] border border-line-strong bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b border-line bg-raised/70 px-3.5 py-2">
          <AppIcon app={app} size={20} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{subject ?? to}</span>
          <span className="text-[12px] text-muted">{approvedBy ? "Sent" : "Draft"}</span>
        </div>
        <div className="flex flex-col gap-2 px-3.5 py-3">
          {subject ? (
            <dl className="grid grid-cols-[40px_minmax(0,1fr)] text-[12px] leading-5">
              <dt className="text-muted">To</dt>
              <dd className="truncate">{to}</dd>
            </dl>
          ) : null}
          <p className="text-[13px] leading-[20px]">{body}</p>
        </div>
      </div>
      {!compact ? (
        <div className={cx("flex items-center gap-3 rounded-[16px] border px-3.5 py-2.5", approvedBy ? "border-line bg-raised/60" : "border-line-strong bg-[color:var(--cream)]")}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[13px] font-semibold">{action ?? `Send this reply to ${to}`}</span>
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <Avatar name={from} kind="agent" tone={tone} size={14} />
              Prepared by {from}
            </span>
          </div>
          {approvedBy ? (
            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[color:var(--sage)] px-3 text-[12px] font-medium text-sage-ink">
              <Check className="size-3.5" strokeWidth={2} />
              Approved by {approvedBy}
            </span>
          ) : (
            <span className="flex shrink-0 items-center gap-1">
              <span className="px-2.5 text-[12px] font-medium text-text-2">Decline</span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-[12px] font-medium text-on-primary">
                <Check className="size-3.5" strokeWidth={2} />
                Approve
              </span>
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}

const RAIL = [House, MessagesSquare, Stamp, Bot, Workflow, Plug];

const ROOMS = [
  { name: "orders-dubai", who: "Iris", kind: "agent" as const, tone: "slate", text: "Drafted a reply to Al Masa", time: "now", unread: 1, active: true },
  { name: "finance", who: "Bilal", kind: "agent" as const, tone: "sage", text: "3 invoices are past 30 days", time: "12m", unread: 3, lock: true },
  { name: "support-whatsapp", who: "Sami", kind: "agent" as const, tone: "teal", text: "Answered 14 customers today", time: "1h", unread: 0 },
  { name: "general", who: "Omar Haq", kind: "user" as const, text: "Lahore shipment left on time", time: "2h", unread: 0 },
  { name: "hiring", who: "Hana", kind: "agent" as const, tone: "clay", text: "Six strong matches for ops", time: "1d", unread: 0, lock: true },
];

/** The full app, as the hero shows it. */
export function AppWindow() {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line-strong bg-bg shadow-lg">
      <div className="grid h-[600px] grid-cols-[56px_minmax(0,1fr)] md:grid-cols-[56px_272px_minmax(0,1fr)] xl:grid-cols-[56px_272px_minmax(0,1fr)_300px]">
        <div className="flex flex-col items-center gap-1 border-r border-line bg-rail py-3">
          <span className="mb-3 flex size-9 items-center justify-center">
            <LogoMark size={20} />
          </span>
          {RAIL.map((Icon, i) => (
            <span key={i} className={cx("relative flex size-9 items-center justify-center rounded-xl", i === 1 ? "bg-card text-text shadow-sm ring-1 ring-line-strong" : "text-muted")}>
              <Icon className="size-4" strokeWidth={1.5} />
              {i === 2 ? <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" /> : null}
            </span>
          ))}
          <span className="mt-auto">
            <Avatar name="Farah Siddiqui" kind="user" size={28} />
          </span>
        </div>

        <div className="hidden flex-col border-r border-line bg-sidebar md:flex">
          <div className="px-4 pt-4 pb-3">
            <p className="display-soft text-[15px]">Noorani Textiles</p>
            <p className="font-mono text-[10px] text-muted">Team · 6/25 agents</p>
          </div>
          <div className="px-4">
            <div className="flex h-8 items-center gap-2 rounded-[10px] bg-raised px-3 text-[12px] text-placeholder">
              <Search className="size-3.5" strokeWidth={1.5} /> Find a room
            </div>
            <div className="mt-3 flex gap-1 text-[12px]">
              <span className="rounded-full bg-primary px-2.5 py-1 text-on-primary">All</span>
              <span className="rounded-full px-2.5 py-1 text-text-2">Unread 4</span>
            </div>
          </div>
          <div className="mt-3 flex flex-col px-2">
            {ROOMS.map((r) => (
              <div key={r.name} className={cx("flex items-start gap-2.5 rounded-xl px-2.5 py-2", r.active && "bg-card shadow-sm ring-1 ring-line-strong")}>
                <Avatar name={r.who} kind={r.kind} tone={r.tone} size={32} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-baseline gap-2">
                    <span className={cx("min-w-0 flex-1 truncate text-[13px]", r.unread ? "font-semibold" : "font-medium")}>
                      {r.lock ? <Lock className="mr-1 inline size-3 text-muted" strokeWidth={1.5} /> : <span className="text-muted">#</span>}
                      {r.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted">{r.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cx("min-w-0 flex-1 truncate text-[12px]", r.unread ? "text-text" : "text-text-2")}>
                      {r.who.split(" ")[0]}: {r.text}
                    </span>
                    {r.unread ? <span className="flex size-4 items-center justify-center rounded-full bg-badge font-mono text-[10px] text-[color:var(--bg)]">{r.unread}</span> : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex h-14 items-center gap-2.5 border-b border-line px-5">
            <span className="flex size-8 items-center justify-center rounded-full bg-raised text-text-2">
              <Hash className="size-3.5" strokeWidth={1.5} />
            </span>
            <div className="flex flex-col">
              <span className="text-[13px] leading-4 font-semibold">orders-dubai</span>
              <span className="text-[11px] leading-4 text-muted">3 people, 2 agents · Wholesale orders to the UAE</span>
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-4 overflow-hidden px-5 py-5">
            <Msg name="Farah Siddiqui" kind="user">
              <Bubble>
                <span className="rounded bg-accent-soft px-1 text-accent-ink">@iris</span> anything from Al Masa? They wanted dates for the Dubai order.
              </Bubble>
            </Msg>
            <Msg name="Iris" kind="agent" tone="slate" role="Inbox triage">
              Yes, two emails since yesterday. They confirmed 40 units of cotton lawn, delivery by the 14th, on 30-day terms like October.
            </Msg>
            <div className="flex gap-2.5">
              <span className="w-[30px] shrink-0" />
              <PaperDraft
                from="Iris"
                to="procurement@almasa.ae"
                subject="Re: Order 2231, 40 units of cotton lawn"
                body="Hi Khalid, confirmed: 40 units leave Karachi on the 6th and reach Jebel Ali by the 12th. Invoice follows on 30-day terms."
              />
            </div>
          </div>
          <div className="px-5 pb-4">
            <div className="rounded-2xl border border-line-strong bg-card">
              <p className="px-4 pt-3 text-[13px] text-placeholder">Message #orders-dubai</p>
              <div className="flex items-center px-2 pb-2">
                <span className="flex size-7 items-center justify-center text-muted">
                  <AtSign className="size-4" strokeWidth={1.5} />
                </span>
                <span className="ml-auto flex size-7 items-center justify-center rounded-lg bg-primary text-on-primary opacity-30">
                  <ArrowUp className="size-3.5" strokeWidth={2} />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden flex-col gap-4 border-l border-line bg-sidebar p-4 xl:flex">
          <p className="text-[11px] font-medium text-muted">In this room</p>
          {[
            { n: "Iris", r: "Inbox triage", k: "agent" as const, t: "slate" },
            { n: "Bilal", r: "Bookkeeping", k: "agent" as const, t: "sage" },
            { n: "Farah Siddiqui", r: "Sales lead", k: "user" as const },
            { n: "Omar Haq", r: "Operations", k: "user" as const },
          ].map((m) => (
            <div key={m.n} className="flex items-center gap-2.5">
              <Avatar name={m.n} kind={m.k} tone={m.t} size={28} />
              <div className="flex flex-col">
                <span className="text-[12px] leading-4 font-medium">{m.n}</span>
                <span className="text-[11px] leading-4 text-muted">{m.r}</span>
              </div>
            </div>
          ))}
          <p className="mt-2 text-[11px] font-medium text-muted">Memory</p>
          <MemoryStack title="October orders, Al Masa" meta="18.4k tokens folded · 4 cards" />
          <div className="rounded-xl border border-line-strong bg-card p-3">
            <p className="text-[12px] font-medium">Shipping via Jebel Ali</p>
            <p className="font-mono text-[10px] text-muted">20.1k tokens folded</p>
          </div>
          <div className="rounded-xl border border-line-strong bg-card p-3">
            <p className="text-[12px] font-medium">Price list, autumn</p>
            <p className="font-mono text-[10px] text-muted">19.7k tokens folded</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MemoryStack({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="relative pb-2">
      <div className="absolute inset-x-3 bottom-0 h-4 rounded-xl border border-line-strong bg-card" />
      <div className="absolute inset-x-1.5 bottom-1 h-4 rounded-xl border border-line-strong bg-card" />
      <div className="relative rounded-xl border border-line-strong bg-card p-3 shadow-sm">
        <p className="text-[12px] font-medium">{title}</p>
        <p className="font-mono text-[10px] text-muted">{meta}</p>
      </div>
    </div>
  );
}

/** A framed room fragment for the use-case rows. */
export function RoomFrame({ room, by, children }: { room: string; by: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line-strong bg-bg shadow-lg">
      <div className="flex h-14 items-center gap-2.5 border-b border-line px-5">
        <span className="flex size-8 items-center justify-center rounded-full bg-raised text-text-2">
          <Hash className="size-3.5" strokeWidth={1.5} />
        </span>
        <div className="flex flex-col">
          <span className="text-[13px] leading-4 font-semibold">{room}</span>
          <span className="text-[11px] leading-4 text-muted">{by}</span>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5">{children}</div>
    </div>
  );
}

const STATUS: Record<string, string> = {
  Paid: "bg-[#dfe6d8] text-[#3d5a48]",
  Overdue: "bg-[#f3d3c8] text-[#8a3b25]",
  Reminded: "bg-[#efe3c4] text-[#7a5a10]",
  Due: "bg-raised text-text-2",
};

export function InvoiceTable() {
  const rows = [
    ["Al Masa Trading", "AED 18,200", "Oct 30", "Paid"],
    ["Gulf Weave", "AED 12,400", "Nov 20", "Reminded"],
    ["Karachi Cotton Co.", "PKR 2.1M", "Nov 02", "Overdue"],
    ["Bluefin Retail", "AED 6,050", "Nov 26", "Overdue"],
    ["Madina Linen", "PKR 860k", "Dec 04", "Due"],
  ];
  return (
    <div className="w-full max-w-[520px] overflow-hidden rounded-xl border border-line-strong bg-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-[12px] font-semibold">Open invoices</span>
        <span className="font-mono text-[10px] text-muted">from QuickBooks · 5 of 23</span>
      </div>
      <table className="w-full text-[12px]">
        <tbody>
          {rows.map(([c, a, d, s]) => (
            <tr key={c} className="border-b border-line last:border-0">
              <td className="px-4 py-2">{c}</td>
              <td className="px-2 py-2 text-right font-mono tabular">{a}</td>
              <td className="px-2 py-2 font-mono text-text-2">{d}</td>
              <td className="px-4 py-2 text-right">
                <span className={cx("inline-flex rounded-full px-2 py-0.5 text-[11px]", STATUS[s])}>{s}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
