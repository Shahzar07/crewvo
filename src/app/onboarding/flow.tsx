"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, X } from "lucide-react";
import { Avatar, cx } from "@/components/ui";
import { AppIcon, AppStack } from "@/components/app-icon";
import { TEMPLATES } from "@/lib/templates";
import { PLANS, PROVIDERS, type PlanId } from "@/lib/catalog";
import type { FormState } from "@/components/forms";
import { onboardAction } from "./actions";

const STEPS = ["Workspace", "Head of Agents", "Team", "AI", "Invite", "Plan"] as const;
const KEY_PROVIDERS = PROVIDERS.filter((p) => !p.needsBaseUrl);

const card =
  "overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgb(15_14_13/0.04),0_18px_48px_rgb(60_45_25/0.10)]";
const input =
  "h-11 w-full rounded-[10px] border border-black/10 bg-white px-3.5 text-[15px] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#a49c92] focus:border-[#6b7546] focus:shadow-[0_0_0_3px_rgb(107_117_70/0.15)]";
const olive =
  "inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(180deg,#7a8453,#636c40)] px-5 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_1px_2px_rgb(0_0_0/0.12)] transition-[filter,opacity] duration-150 hover:brightness-105 disabled:opacity-50";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "your-team";

export function Onboarding({ firstName, initialPlan }: { firstName: string; initialPlan: PlanId }) {
  const [state, formAction] = useActionState<FormState, FormData>(onboardAction, null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [lead, setLead] = useState("inbox");
  const [leadName, setLeadName] = useState("Iris");
  const [team, setTeam] = useState<string[]>([]);
  const [provider, setProvider] = useState("anthropic");
  const [secret, setSecret] = useState("");
  const [invites, setInvites] = useState<string[]>([""]);
  const [plan, setPlan] = useState<PlanId>(initialPlan);

  const leadT = TEMPLATES.find((t) => t.id === lead)!;
  const info = KEY_PROVIDERS.find((p) => p.id === provider)!;
  const last = step === STEPS.length - 1;
  const canNext = step === 0 ? name.trim().length > 0 : true;
  const next = () => canNext && setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const pickLead = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id)!;
    // Keep a custom name; follow the template's name if it was never changed.
    if (leadName === leadT.name || !leadName.trim()) setLeadName(t.name);
    setLead(id);
    setTeam((cur) => cur.filter((x) => x !== id));
  };
  const toggleTeam = (id: string) => setTeam((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 2 ? cur : [...cur, id]));

  const heads: Record<number, { title: React.ReactNode; sub: string }> = {
    0: { title: <>Welcome{firstName ? `, ${firstName}` : ""}.<br /><em className="text-[color:var(--muted)]">Name your workspace.</em></>, sub: "A workspace holds your people, your agents and the rooms where they work together." },
    1: { title: <>Meet your<br /><em className="text-[color:var(--muted)]">Head of Agents.</em></>, sub: "The first agent you hire leads the others. Mention it with anything and it takes the work or hands it on." },
    2: { title: <>Who else is<br /><em className="text-[color:var(--muted)]">at the table?</em></>, sub: "Add up to two more agents. You can hire more, or change these, any time." },
    3: { title: <>Bring your<br /><em className="text-[color:var(--muted)]">own model.</em></>, sub: "Agents think with your key. It is encrypted with your workspace key and never shown again." },
    4: { title: <>Invite<br /><em className="text-[color:var(--muted)]">your team.</em></>, sub: "People see what agents do, approve what they send and work in the same rooms." },
    5: { title: <>Pick how<br /><em className="text-[color:var(--muted)]">you start.</em></>, sub: "Start free with your own keys. Upgrade when your agents need more room." },
  };

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !last && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          next();
        }
      }}
    >
      {/* Everything is submitted at the end, so the steps' fields live in hidden inputs. */}
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="lead" value={lead} />
      <input type="hidden" name="leadName" value={leadName} />
      {team.map((t) => <input key={t} type="hidden" name="team" value={t} />)}
      <input type="hidden" name="provider" value={provider} />
      <input type="hidden" name="secret" value={secret} />
      {invites.map((v, i) => <input key={i} type="hidden" name="invite" value={v} />)}
      <input type="hidden" name="plan" value={plan} />

      <div className="mb-7 flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s} className={cx("h-[3px] flex-1 rounded-full transition-colors duration-300", i <= step ? "bg-[#6b7546]" : "bg-black/[0.08]")} />
          ))}
        </div>
        <span className="font-mono text-[12px] tabular text-muted">
          {step + 1} of {STEPS.length}
        </span>
      </div>

      <div key={step} className="rise">
        <h1 className="mb-3 font-serif text-[clamp(38px,4vw,50px)] leading-[1.02] tracking-[-0.01em]">{heads[step].title}</h1>
        <p className="mb-7 max-w-[44ch] text-[15px] text-text-2">{heads[step].sub}</p>

        {step === 0 && (
          <div className={cx(card, "flex flex-col gap-4 p-7")}>
            <label className="flex flex-col gap-2">
              <span className="text-[14px] font-medium">Workspace name</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Raynaters Tech" autoFocus maxLength={60} />
            </label>
            <p className="flex items-center gap-1 truncate text-[13px] text-muted">
              crewvo.app/w/<span className="truncate text-text">{slug(name)}</span>
            </p>
          </div>
        )}

        {step === 1 && (
          <div className={card}>
            <div className="flex items-center gap-3 border-b border-black/[0.06] p-5">
              <Avatar name={leadName || leadT.name} kind="agent" tone={leadT.tone} size={44} />
              <label className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[12px] text-muted">Name</span>
                <input className={cx(input, "h-10")} value={leadName} onChange={(e) => setLeadName(e.target.value)} maxLength={40} aria-label="Head of Agents name" />
              </label>
            </div>
            <ul className="max-h-[296px] overflow-y-auto p-2">
              {TEMPLATES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => pickLead(t.id)}
                    className={cx(
                      "flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-150",
                      lead === t.id ? "bg-[#f1f0e6]" : "hover:bg-[#f7f5f1]",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-medium">{t.role}</span>
                      <span className="truncate text-[13px] text-text-2">{t.summary}</span>
                    </span>
                    <AppStack apps={t.toolkits} size={20} />
                    <Radio on={lead === t.id} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 2 && (
          <div className={card}>
            <ul className="max-h-[360px] overflow-y-auto p-2">
              {TEMPLATES.filter((t) => t.id !== lead).map((t) => {
                const on = team.includes(t.id);
                const full = !on && team.length >= 2;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => toggleTeam(t.id)}
                      className={cx(
                        "flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-150",
                        on ? "bg-[#f1f0e6]" : "hover:bg-[#f7f5f1]",
                        full && "opacity-45",
                      )}
                    >
                      <Avatar name={t.name} kind="agent" tone={t.tone} size={34} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[14px]">
                          <span className="font-medium">{t.name}</span> <span className="text-text-2">· {t.role}</span>
                        </span>
                        <span className="truncate text-[13px] text-text-2">{t.summary}</span>
                      </span>
                      <span className={cx("flex size-5 shrink-0 items-center justify-center rounded-[6px] border", on ? "border-[#6b7546] bg-[#6b7546] text-white" : "border-black/15")}>
                        {on ? <Check className="size-3.5" strokeWidth={2.4} /> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-black/[0.06] bg-[#f5f3ef] px-5 py-3 text-[13px] text-text-2">
              {team.length ? `${leadName || leadT.name} + ${team.length} more` : `${leadName || leadT.name} on their own for now`} · Free holds 3 agents
            </div>
          </div>
        )}

        {step === 3 && (
          <div className={cx(card, "flex flex-col gap-5 p-7")}>
            <div className="grid grid-cols-3 gap-2">
              {KEY_PROVIDERS.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProvider(p.id)}
                  className={cx(
                    "h-10 truncate rounded-[10px] border px-2 text-[13px] font-medium transition-colors duration-150",
                    provider === p.id ? "border-[#6b7546] bg-[#f1f0e6] text-text" : "border-black/10 text-text-2 hover:bg-[#f7f5f1]",
                  )}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-2">
              <span className="flex items-baseline justify-between text-[14px] font-medium">
                {info.name} API key
                <a href={info.keyUrl} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-[#4f7a2a] hover:text-[#3d6020]">
                  Get a key
                </a>
              </span>
              <input
                className={input}
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder={info.keyHint}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <p className="text-[13px] text-muted">On a paid plan, agents can also run on Crewvo AI credits when there is no key.</p>
          </div>
        )}

        {step === 4 && (
          <div className={cx(card, "flex flex-col gap-3 p-7")}>
            <span className="text-[14px] font-medium">Email addresses</span>
            {invites.map((v, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={input}
                  type="email"
                  value={v}
                  onChange={(e) => setInvites((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={["farah@company.com", "bilal@company.com", "sami@company.com"][i % 3]}
                  autoFocus={i === invites.length - 1 && i > 0}
                />
                {invites.length > 1 && (
                  <button type="button" aria-label="Remove" onClick={() => setInvites((cur) => cur.filter((_, j) => j !== i))} className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-[#f7f5f1] hover:text-text">
                    <X className="size-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            ))}
            {invites.length < 10 && (
              <button type="button" onClick={() => setInvites((cur) => [...cur, ""])} className="flex items-center gap-1.5 self-start text-[14px] font-semibold text-[#4f7a2a] hover:text-[#3d6020]">
                <Plus className="size-4" strokeWidth={2} /> Add another
              </button>
            )}
          </div>
        )}

        {step === 5 && (
          <div className={cx(card, "p-2")}>
            {PLANS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlan(p.id)}
                className={cx("flex w-full items-center gap-4 rounded-[14px] px-4 py-3 text-left transition-colors duration-150", plan === p.id ? "bg-[#f1f0e6]" : "hover:bg-[#f7f5f1]")}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-medium">{p.name}</span>
                  <span className="truncate text-[13px] text-text-2">
                    {p.agents} agents · {p.blurb}
                  </span>
                </span>
                <span className="text-[15px] font-medium tabular">
                  ${p.price}
                  {p.price ? <span className="text-[12px] font-normal text-muted">/mo</span> : null}
                </span>
                <Radio on={plan === p.id} />
              </button>
            ))}
          </div>
        )}

        {state?.error ? <p className="mt-4 text-[13px] text-negative">{state.error}</p> : null}

        <div className="mt-6 flex items-center gap-3">
          {step > 0 ? (
            <button type="button" onClick={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-[10px] border border-black/10 bg-white text-text-2 shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:text-text">
              <ArrowLeft className="size-4" strokeWidth={1.75} />
            </button>
          ) : null}
          {last ? (
            <Finish label={plan === "free" ? `Open ${name.trim() || "the workspace"}` : "Continue to checkout"} />
          ) : (
            <button type="button" onClick={next} disabled={!canNext} className={cx(olive, "flex-1")}>
              Continue <ArrowRight className="size-4" strokeWidth={2} />
            </button>
          )}
        </div>
        {(step === 3 && !secret) || (step === 4 && !invites.some(Boolean)) ? (
          <button type="button" onClick={next} className="mt-4 w-full text-center text-[14px] text-text-2 underline decoration-[color:var(--line-strong)] underline-offset-4 hover:text-text">
            Not now
          </button>
        ) : null}
        {step === 1 && (
          <p className="mt-5 flex items-center gap-2 text-[13px] text-muted">
            <AppIcon app={leadT.toolkits[0]} size={16} /> Connect {leadT.name === leadName ? leadT.name : leadName}&apos;s apps after setup, from Connections.
          </p>
        )}
      </div>
    </form>
  );
}

function Radio({ on }: { on: boolean }) {
  return (
    <span className={cx("flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150", on ? "border-[#6b7546] bg-[#6b7546]" : "border-black/15 bg-white")}>
      {on ? <span className="size-2 rounded-full bg-white" /> : null}
    </span>
  );
}

function Finish({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cx(olive, "flex-1")}>
      {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.75} /> : null}
      {pending ? "Setting up your table" : label}
      {pending ? null : <ArrowRight className="size-4" strokeWidth={2} />}
    </button>
  );
}
