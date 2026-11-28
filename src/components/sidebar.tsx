"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bot,
  ChevronsUpDown,
  Gauge,
  Hash,
  House,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Moon,
  Plug,
  Plus,
  Settings,
  Stamp,
  Sun,
  Workflow,
  X,
} from "lucide-react";
import { Avatar, LogoMark, cx } from "./ui";
import { logout } from "@/app/(auth)/actions";
import { plan as planInfo } from "@/lib/catalog";

type Props = {
  workspace: { id: string; name: string; slug: string; plan: string };
  workspaces: { id: string; name: string; slug: string; plan: string }[];
  rooms: { id: string; name: string; visibility: string }[];
  pending: number;
  agentCount: number;
  user: { name: string; email: string };
};

const ICON = { className: "size-4 shrink-0", strokeWidth: 1.5 } as const;

export function Sidebar(props: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} className="flex size-9 items-center justify-center rounded-lg text-text-2 hover:bg-raised" aria-label="Open navigation">
          <Menu {...ICON} />
        </button>
        <span className="truncate font-medium">{props.workspace.name}</span>
      </div>
      <div className="h-14 lg:hidden" />
      {open ? <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setOpen(false)} /> : null}
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-sidebar transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <SidebarBody {...props} onClose={() => setOpen(false)} />
      </aside>
    </>
  );
}

function SidebarBody({ workspace, workspaces, rooms, pending, agentCount, user, onClose }: Props & { onClose: () => void }) {
  const pathname = usePathname();
  const base = `/w/${workspace.slug}`;
  const [switcher, setSwitcher] = useState(false);
  const limit = planInfo(workspace.plan).agents;

  const nav = [
    { href: base, label: "Overview", icon: House, exact: true },
    { href: `${base}/approvals`, label: "Approvals", icon: Stamp, count: pending },
    { href: `${base}/agents`, label: "Agents", icon: Bot, meta: `${agentCount}/${limit}` },
    { href: `${base}/workflows`, label: "Workflows", icon: Workflow },
    { href: `${base}/connections`, label: "Apps", icon: Plug },
  ];
  const admin = [
    { href: `${base}/keys`, label: "Keys", icon: KeyRound },
    { href: `${base}/usage`, label: "Usage", icon: Gauge },
    { href: `${base}/settings`, label: "Settings", icon: Settings },
  ];
  const active = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="flex h-full flex-col">
      <div className="relative px-3 pt-3">
        <button
          onClick={() => setSwitcher((s) => !s)}
          className="flex h-11 w-full items-center gap-3 rounded-[10px] px-2 text-left transition-colors hover:bg-raised"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-card text-text shadow-sm ring-1 ring-line">
            <LogoMark size={16} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[14px] font-medium leading-5">{workspace.name}</span>
            <span className="text-[12px] leading-4 text-muted">{planInfo(workspace.plan).name} plan</span>
          </span>
          <ChevronsUpDown className="size-4 text-muted" strokeWidth={1.5} />
        </button>
        {switcher ? (
          <div className="absolute inset-x-3 top-[52px] z-10 flex flex-col gap-0.5 rounded-xl border border-line bg-card p-1 shadow-md rise">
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
        <button onClick={onClose} className="absolute right-4 top-5 flex size-7 items-center justify-center rounded-md text-muted lg:hidden" aria-label="Close navigation">
          <X className="size-4" strokeWidth={1.5} />
        </button>
      </div>

      <nav className="flex flex-1 flex-col overflow-y-auto px-3 pb-3 scrollbar-quiet">
        <div className="mt-4 flex flex-col gap-0.5">
          {nav.map((item) => (
            <NavRow key={item.href} {...item} active={active(item.href, item.exact)} />
          ))}
        </div>

        <div className="mt-6 mb-2 flex items-center justify-between px-2">
          <span className="text-[12px] font-medium text-muted">Rooms</span>
          <Link href={`${base}/rooms/new`} className="flex size-6 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-text" aria-label="New room">
            <Plus className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
        <div className="flex flex-col gap-0.5">
          {rooms.map((r) => (
            <NavRow
              key={r.id}
              href={`${base}/r/${r.id}`}
              label={r.name}
              icon={r.visibility === "private" ? Lock : Hash}
              active={active(`${base}/r/${r.id}`)}
            />
          ))}
        </div>

        <div className="mt-6 mb-2 px-2">
          <span className="text-[12px] font-medium text-muted">Workspace</span>
        </div>
        <div className="flex flex-col gap-0.5">
          {admin.map((item) => (
            <NavRow key={item.href} {...item} active={active(item.href)} />
          ))}
        </div>
      </nav>

      <div className="flex items-center gap-2 border-t border-line px-3 py-3">
        <Avatar name={user.name} kind="user" size={28} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] font-medium leading-4">{user.name}</span>
          <span className="truncate text-[12px] leading-4 text-muted">{user.email}</span>
        </span>
        <ThemeToggle />
        <form action={logout}>
          <button className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text" aria-label="Log out" title="Log out">
            <LogOut className="size-4" strokeWidth={1.5} />
          </button>
        </form>
      </div>
    </div>
  );
}

function NavRow({
  href,
  label,
  icon: Icon,
  active,
  count,
  meta,
}: {
  href: string;
  label: string;
  icon: typeof House;
  active: boolean;
  count?: number;
  meta?: string;
}) {
  return (
    <Link
      href={href}
      className={cx(
        "flex h-8 items-center gap-2.5 rounded-lg px-2 text-[14px] transition-colors duration-150",
        active ? "bg-card text-text shadow-sm ring-1 ring-line" : "text-text-2 hover:bg-raised hover:text-text",
      )}
    >
      <Icon className={cx("size-4 shrink-0", active ? "text-text" : "text-muted")} strokeWidth={1.5} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count ? (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-accent px-1.5 font-mono text-[11px] text-on-accent tabular">{count}</span>
      ) : meta ? (
        <span className="font-mono text-[12px] text-muted tabular">{meta}</span>
      ) : null}
    </Link>
  );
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
    <button onClick={flip} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text" aria-label="Switch theme" title="Switch theme">
      {dark ? <Sun className="size-4" strokeWidth={1.5} /> : <Moon className="size-4" strokeWidth={1.5} />}
    </button>
  );
}
