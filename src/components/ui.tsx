import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "@/lib/catalog";

export { clsx as cx };

// ---------- Button ----------

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]",
  accent: "bg-accent text-on-accent hover:bg-accent-hover shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]",
  secondary: "bg-card text-text border border-line-strong hover:bg-raised",
  ghost: "text-text-2 hover:text-text hover:bg-raised",
  danger: "text-negative border border-line-strong bg-card hover:bg-raised",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg",
  md: "h-10 px-4 text-[14px] rounded-[10px]",
  lg: "h-12 px-6 text-[15px] rounded-xl",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return clsx(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

// ---------- Form controls ----------

const control =
  "w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] text-text placeholder:text-muted transition-[border-color,box-shadow] duration-150 ease-out hover:border-[color:var(--muted)] focus:outline-none focus:border-accent focus:ring-2 focus:ring-[color:var(--focus)]/30";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={clsx(control, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(control, "py-2 leading-[22px] resize-y min-h-24", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={clsx(control, "h-9 pr-8 appearance-none bg-no-repeat bg-[right_10px_center]", className)} style={{ backgroundImage: CHEVRON }} {...props}>
      {children}
    </select>
  );
}

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2375716a' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-text">
        {label}
      </label>
      {children}
      {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
    </div>
  );
}

// ---------- Surfaces ----------

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={clsx("rounded-[20px] bg-card shadow-[0_0_0_0.5px_var(--line-strong),0_1px_3px_rgb(15_14_13/0.04)]", className)} {...props} />;
}

export function Meta({ className, ...props }: ComponentProps<"span">) {
  return <span className={clsx("font-mono text-[12px] leading-4 text-muted tabular", className)} {...props} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-line-strong bg-card px-1 font-mono text-[11px] text-muted shadow-[0_1px_0_var(--line-strong)]">
      {children}
    </kbd>
  );
}

export function StatusDot({ tone = "muted" }: { tone?: "positive" | "negative" | "warning" | "muted" | "accent" }) {
  const map = {
    positive: "bg-positive",
    negative: "bg-negative",
    warning: "bg-warning",
    muted: "bg-[color:var(--muted)]",
    accent: "bg-accent",
  };
  return <span aria-hidden className={clsx("inline-block size-1.5 shrink-0 rounded-full", map[tone])} />;
}

// ---------- Avatars (signature: agents square, people round) ----------

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/**
 * Illustrated portraits. People sit in circles; agents sit in rounded squares on their
 * tone, with a small ledger-green mark. The shape tells you who is who at a glance.
 */
export function Avatar({
  name,
  kind,
  tone = "slate",
  size = 28,
  seed,
  className,
}: {
  name: string;
  kind: "user" | "agent" | "app";
  tone?: Tone | string;
  size?: number;
  seed?: string;
  className?: string;
}) {
  if (kind === "app") {
    return (
      <span
        aria-hidden
        className={clsx("inline-flex shrink-0 items-center justify-center rounded-lg border border-line bg-card font-medium text-text-2 select-none", className)}
        style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.42)) }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  const isAgent = kind === "agent";
  const radius = isAgent ? Math.max(5, Math.round(size * 0.3)) : size;
  const src = `/api/avatar/${encodeURIComponent(seed ?? name)}?tone=${isAgent ? tone : "person"}`;
  return (
    <span aria-hidden className={clsx("relative inline-flex shrink-0 select-none", className)} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className="block size-full object-cover"
        style={{ borderRadius: radius, boxShadow: "inset 0 0 0 0.5px var(--line-strong)", background: "var(--raised)" }}
      />
      {isAgent && size >= 24 ? (
        <span
          className="absolute -right-0.5 -bottom-0.5 rounded-full bg-accent ring-2 ring-[color:var(--bg)]"
          style={{ width: Math.max(6, Math.round(size * 0.24)), height: Math.max(6, Math.round(size * 0.24)) }}
        />
      ) : null}
    </span>
  );
}

// ---------- Page scaffolding ----------

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        <h1 className="display-soft text-[30px] leading-[36px]">{title}</h1>
        {description ? <p className="max-w-[60ch] text-[14px] text-text-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="min-h-[calc(100dvh-56px)] bg-group lg:min-h-dvh">
      <div className={clsx("mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 py-10 lg:px-10", className)}>{children}</div>
    </div>
  );
}

export function Empty({ title, body, action, icon }: { title: string; body?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      {icon ? <div className="text-muted">{icon}</div> : null}
      <p className="text-[15px] font-medium">{title}</p>
      {body ? <p className="max-w-[44ch] text-[14px] text-text-2">{body}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function Section({ title, description, children, actions }: { title: string; description?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-[16px] font-medium">{title}</h2>
          {description ? <p className="text-[13px] text-text-2">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={clsx("inline-flex items-baseline text-[21px] leading-none text-text select-none", className)}
      style={{ fontFamily: "var(--font-display)", fontStretch: "108%", fontWeight: 800, letterSpacing: "-0.045em" }}
      aria-label="crewvo"
    >
      <span aria-hidden>crewv</span>
      <LogoO />
    </span>
  );
}

/** The final "o" of the wordmark: a ring with a green dot, someone at the centre of the room. */
function LogoO() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" style={{ width: "0.66em", height: "0.66em", marginLeft: "0.02em", transform: "translateY(0.04em)" }}>
      <circle cx="10" cy="10" r="7.4" fill="none" stroke="currentColor" strokeWidth="3.6" />
      <circle cx="10" cy="10" r="2.6" fill="var(--accent)" />
    </svg>
  );
}

/** Symbol-only mark for tight spaces (rail, favicon): the "o" on its own. */
export function LogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="3.8" />
      <circle cx="10" cy="10" r="2.8" fill="var(--accent)" />
    </svg>
  );
}

export function timeAgo(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} d ago`;
  return d.toLocaleDateString("en", { month: "short", day: "numeric" });
}

export function money(micros: number) {
  const usd = micros / 1_000_000;
  if (usd === 0) return "$0.00";
  if (usd < 0.01) return "<$0.01";
  return `$${usd.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function compact(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}
