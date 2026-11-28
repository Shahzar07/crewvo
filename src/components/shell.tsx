"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bot,
  CreditCard,
  Gauge,
  Hash,
  House,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  MessagesSquare,
  Moon,
  Plug,
  Plus,
  Search,
  Settings,
  Stamp,
  Sun,
  Workflow,
  X,
} from "lucide-react";
import { Avatar, LogoMark, cx } from "./ui";
import { SignOutButton } from "@clerk/nextjs";
import { plan as planInfo } from "@/lib/catalog";
import type { RoomListItem } from "@/lib/room-list";

type Props = {
  workspace: { id: string; name: string; slug: string; plan: string };
  workspaces: { id: string; name: string; slug: string; plan: string }[];
  rooms: RoomListItem[];
  pending: number;
  agentCount: number;
  user: { id: string; name: string; email: string };
  children: ReactNode;
};

export function Shell(props: Props) {
  const pathname = usePathname();
  const base = `/w/${props.workspace.slug}`;
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [pathname]);
  // The room list lives next to the conversation, like an inbox. Other pages get the full width.
  const showRooms = pathname === base || pathname.startsWith(`${base}/r/`) || pathname.startsWith(`${base}/rooms`);

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* mobile bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setDrawer(true)} className="flex size-9 items-center justify-center rounded-lg text-text-2 hover:bg-raised" aria-label="Open navigation">
          <Menu className="size-[18px]" strokeWidth={1.5} />
        </button>
        <LogoMark size={18} />
        <span className="truncate font-medium">{props.workspace.name}</span>
      </div>

      {drawer ? <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setDrawer(false)} /> : null}
      <div
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          drawer ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Rail {...props} base={base} pathname={pathname} />
        <div className={cx("w-[300px] border-r border-line bg-sidebar", showRooms ? "lg:flex" : "lg:hidden", "flex")}>
          <RoomsPanel {...props} base={base} pathname={pathname} onClose={() => setDrawer(false)} />
        </div>
      </div>

      <main className="min-w-0 flex-1">{props.children}</main>
    </div>
  );
}

function Rail({ base, pathname, pending, user, workspace }: Props & { base: string; pathname: string }) {
  const items = [
    { href: base, label: "Home", icon: House, exact: true },
    { href: `${base}/rooms`, label: "Rooms", icon: MessagesSquare, match: [`${base}/r/`, `${base}/rooms`] },
    { href: `${base}/approvals`, label: "Approvals", icon: Stamp, count: pending },
    { href: `${base}/agents`, label: "Agents", icon: Bot },
    { href: `${base}/workflows`, label: "Workflows", icon: Workflow },
    { href: `${base}/connections`, label: "Apps", icon: Plug },
  ];
  const lower = [
    { href: `${base}/usage`, label: "Usage", icon: Gauge },
    { href: `${base}/billing`, label: "Billing", icon: CreditCard },
    { href: `${base}/keys`, label: "Keys", icon: KeyRound },
    { href: `${base}/settings`, label: "Settings", icon: Settings },
  ];
  const isActive = (i: { href: string; exact?: boolean; match?: string[] }) =>
    i.exact ? pathname === i.href : (i.match ?? [i.href]).some((m) => pathname === m || pathname.startsWith(m.endsWith("/") ? m : `${m}/`) || pathname === m);
  const [menu, setMenu] = useState(false);

  return (
    <nav className="flex h-full w-[64px] flex-col items-center border-r border-line bg-rail py-3" aria-label="Workspace">
      <Link href={base} className="mb-4 flex size-10 items-center justify-center rounded-xl text-text" title={workspace.name}>
        <LogoMark size={22} />
      </Link>
      <div className="flex flex-col items-center gap-1">
        {items.map((i) => (
          <RailItem key={i.href} {...i} active={isActive(i)} />
        ))}
      </div>
      <div className="mt-auto flex flex-col items-center gap-1">
        {lower.map((i) => (
          <RailItem key={i.href} {...i} active={isActive(i)} />
        ))}
        <ThemeToggle />
        <div className="relative mt-2">
          <button onClick={() => setMenu((m) => !m)} className="rounded-full" aria-label="Account">
            <Avatar name={user.name} kind="user" size={32} />
          </button>
          {menu ? (
            <div className="absolute bottom-0 left-12 z-10 w-60 rounded-xl border border-line-strong bg-card p-1 shadow-md rise">
              <div className="px-3 py-2">
                <p className="truncate text-[14px] font-medium">{user.name}</p>
                <p className="truncate text-[12px] text-muted">{user.email}</p>
              </div>
              <SignOutButton redirectUrl="/">
                <button className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-[14px] text-text-2 hover:bg-raised hover:text-text">
                  <LogOut className="size-4" strokeWidth={1.5} />
                  Log out
                </button>
              </SignOutButton>
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}

function RailItem({ href, label, icon: Icon, active, count }: { href: string; label: string; icon: typeof House; active: boolean; count?: number }) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cx(
        "group relative flex size-10 items-center justify-center rounded-xl transition-colors duration-150",
        active ? "bg-card text-text shadow-sm ring-1 ring-line-strong" : "text-muted hover:bg-raised hover:text-text",
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.5} />
      {count ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent ring-2 ring-[color:var(--rail)]" /> : null}
      <span className="pointer-events-none absolute left-12 z-20 rounded-md bg-primary px-2 py-1 text-[12px] whitespace-nowrap text-on-primary opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
        {label}
        {count ? ` · ${count}` : ""}
      </span>
    </Link>
  );
}

function RoomsPanel({ workspace, workspaces, rooms, agentCount, base, pathname, onClose }: Props & { base: string; pathname: string; onClose: () => void }) {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [query, setQuery] = useState("");
  const [switcher, setSwitcher] = useState(false);
  const p = planInfo(workspace.plan);
  const unreadTotal = rooms.reduce((n, r) => n + r.unread, 0);
  const filtered = rooms.filter((r) => (tab === "unread" ? r.unread > 0 : true) && (!query || r.name.includes(query.toLowerCase())));
  const groups = [
    { label: "Rooms", items: filtered.filter((r) => r.visibility === "public") },
    { label: "Private", items: filtered.filter((r) => r.visibility === "private") },
  ];

  return (
    <div className="flex h-full w-full flex-col">
      <div className="relative flex items-center gap-2 px-4 pt-4 pb-3">
        <button onClick={() => setSwitcher((s) => !s)} className="flex min-w-0 flex-1 flex-col items-start rounded-lg px-1 py-0.5 text-left hover:bg-raised">
          <span className="w-full truncate display-soft text-[17px] leading-6">{workspace.name}</span>
          <span className="font-mono text-[11px] text-muted">
            {p.name} · {agentCount}/{p.agents} agents
          </span>
        </button>
        <Link href={`${base}/rooms/new`} className="flex size-8 items-center justify-center rounded-lg text-text-2 hover:bg-raised hover:text-text" aria-label="New room" title="New room">
          <Plus className="size-[18px]" strokeWidth={1.5} />
        </Link>
        <button onClick={onClose} className="flex size-8 items-center justify-center rounded-lg text-muted lg:hidden" aria-label="Close navigation">
          <X className="size-4" strokeWidth={1.5} />
        </button>
        {switcher ? (
          <div className="absolute inset-x-3 top-[68px] z-10 flex flex-col gap-0.5 rounded-xl border border-line-strong bg-card p-1 shadow-md rise">
            {workspaces.map((w) => (
              <Link key={w.id} href={`/w/${w.slug}`} className={cx("flex h-9 items-center rounded-lg px-3 text-[14px] hover:bg-raised", w.id === workspace.id && "bg-raised")}>
                {w.name}
              </Link>
            ))}
            <Link href="/onboarding" className="flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] text-text-2 hover:bg-raised">
              <Plus className="size-4" strokeWidth={1.5} />
              New workspace
            </Link>
          </div>
        ) : null}
      </div>

      <div className="px-4">
        <label className="flex h-9 items-center gap-2 rounded-[10px] bg-raised px-3 text-text-2 focus-within:ring-2 focus-within:ring-[color:var(--focus)]">
          <Search className="size-4 text-muted" strokeWidth={1.5} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a room" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
        </label>
        <div className="mt-3 flex gap-1">
          {(["all", "unread"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cx("h-7 rounded-full px-3 text-[13px] transition-colors", tab === t ? "bg-primary text-on-primary" : "text-text-2 hover:bg-raised")}
            >
              {t === "all" ? "All" : `Unread${unreadTotal ? ` ${unreadTotal}` : ""}`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex-1 overflow-y-auto px-2 pb-4 scrollbar-quiet">
        {groups.map((g) =>
          g.items.length ? (
            <div key={g.label} className="mb-3">
              <p className="px-3 pt-2 pb-1 text-[12px] font-medium text-muted">{g.label}</p>
              {g.items.map((r) => (
                <RoomRow key={r.id} room={r} href={`${base}/r/${r.id}`} active={pathname === `${base}/r/${r.id}`} />
              ))}
            </div>
          ) : null,
        )}
        {!filtered.length ? <p className="px-3 py-6 text-[13px] text-muted">{tab === "unread" ? "You are all caught up." : "No rooms match."}</p> : null}
      </div>
    </div>
  );
}

function RoomRow({ room, href, active }: { room: RoomListItem; href: string; active: boolean }) {
  const lead = room.last && room.last.authorKind !== "system" ? room.last : null;
  return (
    <Link
      href={href}
      className={cx(
        "flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150",
        active ? "bg-card shadow-sm ring-1 ring-line-strong" : "hover:bg-raised",
      )}
    >
      <span className="relative mt-0.5">
        {lead ? (
          <Avatar name={lead.author} kind={lead.authorKind === "agent" ? "agent" : "user"} tone={lead.tone} size={36} />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-raised text-muted">
            {room.visibility === "private" ? <Lock className="size-4" strokeWidth={1.5} /> : <Hash className="size-4" strokeWidth={1.5} />}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline gap-2">
          <span className={cx("min-w-0 flex-1 truncate text-[14px]", room.unread ? "font-semibold" : "font-medium")}>
            <span className="text-muted">{room.visibility === "private" ? "" : "#"}</span>
            {room.name}
          </span>
          {room.last ? <span className="shrink-0 font-mono text-[11px] text-muted">{shortAgo(room.last.at)}</span> : null}
        </span>
        <span className="flex items-center gap-2">
          <span className={cx("min-w-0 flex-1 truncate text-[13px]", room.unread ? "text-text" : "text-text-2")}>
            {room.last ? `${lead ? `${lead.author.split(" ")[0]}: ` : ""}${room.last.body}` : room.topic || "No messages yet"}
          </span>
          {room.unread ? (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-badge px-1 font-mono text-[11px] text-[color:var(--bg)] tabular">{room.unread}</span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}

function shortAgo(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric" });
}

function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setDark(t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  const flip = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("crewvo-theme", next);
    } catch {}
    setDark(!dark);
  };
  return (
    <button onClick={flip} className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-text" aria-label="Switch theme" title="Switch theme">
      {dark ? <Sun className="size-[18px]" strokeWidth={1.5} /> : <Moon className="size-[18px]" strokeWidth={1.5} />}
    </button>
  );
}
