import Link from "next/link";
import { Logo } from "../ui";
import { AppIcon } from "../app-icon";

/**
 * The left half of sign-in, sign-up and onboarding: the team-and-agents painting, a hand-cut
 * scalloped edge, and small activity chips drifting over it as if the people in it are at work.
 */
const CHIPS = [
  { text: "Iris drafted a reply to Al Masa", app: "gmail", x: "8%", y: "22%", delay: "0s" },
  { text: "Approved by Farah · sent", app: null, x: "40%", y: "38%", delay: "2.2s" },
  { text: "Bilal chased 3 late invoices", app: "quickbooks", x: "12%", y: "58%", delay: "4.4s" },
  { text: "Sami answered 14 customers", app: "whatsapp", x: "46%", y: "72%", delay: "6.6s" },
];

export function AuthScene() {
  return (
    <div className="relative hidden h-dvh overflow-hidden lg:sticky lg:top-0 lg:block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-table-1200.webp"
        srcSet="/hero-table-1200.webp 1200w, /hero-table.webp 2400w"
        sizes="50vw"
        alt="An oil painting of people and their agents working together at one long table"
        className="hero-pan absolute inset-0 size-full object-cover object-[46%_50%]"
      />
      {/* scalloped right edge, cut in the page colour */}
      <div
        aria-hidden
        className="absolute inset-y-0 -right-px w-[11px]"
        style={{ background: "radial-gradient(circle at 0 50%, transparent 9px, var(--cream) 9.5px) 0 0 / 11px 20px repeat-y" }}
      />
      <Link href="/" className="absolute top-7 left-8 z-10 rounded-full bg-white/70 px-3 py-1.5 backdrop-blur-md" aria-label="Crewvo home">
        <Logo className="text-[18px]" />
      </Link>
      {CHIPS.map((c) => (
        <span
          key={c.text}
          className="auth-chip absolute z-10 flex items-center gap-2 rounded-full bg-white/55 py-1.5 pr-3.5 pl-1.5 text-[13px] font-medium text-[#2b2620] shadow-[0_4px_16px_rgb(0_0_0/0.12)] ring-1 ring-white/70 backdrop-blur-md"
          style={{ left: c.x, top: c.y, animationDelay: c.delay }}
        >
          {c.app ? (
            <AppIcon app={c.app} size={22} />
          ) : (
            <span className="flex size-[22px] items-center justify-center rounded-full bg-[color:var(--accent)] text-[12px] text-white">✓</span>
          )}
          {c.text}
        </span>
      ))}
    </div>
  );
}

/** Phone and tablet: the painting as a short band on top with a scalloped bottom edge. */
export function AuthSceneBand() {
  return (
    <div className="relative h-[168px] overflow-hidden lg:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero-table-1200.webp" alt="" className="absolute inset-0 size-full object-cover object-[50%_40%]" />
      <Link href="/" className="absolute top-5 left-5 z-10 rounded-full bg-white/70 px-3 py-1 backdrop-blur-md" aria-label="Crewvo home">
        <Logo className="text-[17px]" />
      </Link>
      <div
        aria-hidden
        className="absolute inset-x-0 -bottom-px h-[11px]"
        style={{ background: "radial-gradient(circle at 50% 0, transparent 9px, var(--cream) 9.5px) 0 0 / 20px 11px repeat-x" }}
      />
    </div>
  );
}
