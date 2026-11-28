"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ActionForm, Submit } from "@/components/forms";
import { Avatar, Field, Input, Select, cx } from "@/components/ui";
import { TEMPLATES } from "@/lib/templates";
import { PROVIDERS, toolkitName } from "@/lib/catalog";
import { createWorkspaceAction } from "./actions";
import { AppStack } from "@/components/app-icon";

export function OnboardingForm() {
  const [picked, setPicked] = useState<string[]>(["inbox", "support", "briefing"]);
  const [provider, setProvider] = useState("anthropic");
  const info = PROVIDERS.find((p) => p.id === provider)!;

  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 3 ? cur : [...cur, id]));

  return (
    <ActionForm action={createWorkspaceAction} className="flex flex-col gap-12">
      <Step n={1} title="Name it">
        <div className="max-w-[360px]">
          <Field label="Workspace name" htmlFor="name" hint="Usually your company or team">
            <Input id="name" name="name" placeholder="Raynaters Tech" required autoFocus />
          </Field>
        </div>
      </Step>

      <Step n={2} title="Hire up to three agents" aside={<span className="font-mono text-[12px] text-muted tabular">{picked.length} of 3</span>}>
        <div className="grid gap-2 sm:grid-cols-2">
          {TEMPLATES.map((t) => {
            const on = picked.includes(t.id);
            const full = !on && picked.length >= 3;
            return (
              <label
                key={t.id}
                className={cx(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-[background-color,border-color] duration-150",
                  on ? "border-accent bg-accent-soft" : "border-line bg-card hover:border-line-strong",
                  full && "cursor-not-allowed opacity-50",
                )}
              >
                <input type="checkbox" name="templates" value={t.id} checked={on} disabled={full} onChange={() => toggle(t.id)} className="sr-only" />
                <Avatar name={t.name} kind="agent" tone={t.tone} size={36} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{t.name}</span>
                    <span className="text-text-2">{t.role}</span>
                  </span>
                  <span className="text-[13px] text-text-2">{t.summary}</span>
                  <span className="mt-1 flex items-center gap-2"><AppStack apps={t.toolkits} size={20} /><span className="text-[12px] text-muted">{t.toolkits.map(toolkitName).join(", ")}</span></span>
                </span>
                <span
                  className={cx(
                    "mt-1 flex size-5 shrink-0 items-center justify-center rounded-md border",
                    on ? "border-accent bg-accent text-on-accent" : "border-line-strong",
                  )}
                >
                  {on ? <Check className="size-3.5" strokeWidth={2} /> : null}
                </span>
              </label>
            );
          })}
        </div>
      </Step>

      <Step n={3} title="Add a model key" aside={<span className="text-[13px] text-muted">Optional, you can add it later</span>}>
        <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <Field label="Provider" htmlFor="provider">
            <Select id="provider" name="provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
              {PROVIDERS.filter((p) => !p.needsBaseUrl).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="API key"
            htmlFor="secret"
            hint={
              <>
                Encrypted with your workspace key and used only for your agents.{" "}
                <a href={info.keyUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  Get a {info.name} key
                </a>
              </>
            }
          >
            <Input id="secret" name="secret" type="password" placeholder={info.keyHint} autoComplete="off" spellCheck={false} />
          </Field>
        </div>
      </Step>

      <div className="flex items-center gap-4 border-t border-line pt-8">
        <Submit size="lg" pendingLabel="Setting up">
          Open the workspace
        </Submit>
        <p className="text-[13px] text-muted">Free plan · no card</p>
      </div>
    </ActionForm>
  );
}

function Step({ n, title, aside, children }: { n: number; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-baseline gap-3 text-[17px] font-medium">
          <span className="font-mono text-[12px] text-muted">0{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
