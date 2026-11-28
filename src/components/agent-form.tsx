"use client";

import { useState } from "react";
import { ActionForm, Submit, type FormState } from "./forms";
import { Avatar, Field, Input, Select, Textarea, cx } from "./ui";
import { PROVIDERS, TONES, TOOLKITS } from "@/lib/catalog";

type Key = { id: string; label: string; provider: string; last4: string };
type Values = {
  name: string;
  role: string;
  instructions: string;
  modelKeyId: string | null;
  model: string;
  tone: string;
  toolkits: string[];
};

export function AgentForm({
  action,
  workspaceId,
  agentId,
  keys,
  initial,
  submitLabel,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  workspaceId: string;
  agentId?: string;
  keys: Key[];
  initial?: Partial<Values>;
  submitLabel: string;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [tone, setTone] = useState(initial?.tone ?? "sage");
  const [keyId, setKeyId] = useState(initial?.modelKeyId ?? keys[0]?.id ?? "");
  const provider = keys.find((k) => k.id === keyId)?.provider ?? "anthropic";
  const models = PROVIDERS.find((p) => p.id === provider)?.models ?? [];
  const [model, setModel] = useState(initial?.model ?? models[0]?.id ?? "");
  const [toolkits, setToolkits] = useState<string[]>(initial?.toolkits ?? []);
  const known = new Set(TOOLKITS.map((t) => t.slug));
  const extra = toolkits.filter((t) => !known.has(t));

  return (
    <ActionForm action={action} className="flex flex-col gap-8">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      {agentId ? <input type="hidden" name="agentId" value={agentId} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-end gap-4">
            <Avatar name={name || "?"} kind="agent" tone={tone} size={48} />
            <div className="flex-1">
              <Field label="Name" htmlFor="name">
                <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Iris" required maxLength={40} />
              </Field>
            </div>
          </div>
          <Field label="Role" htmlFor="role" hint="Shown next to the name in rooms">
            <Input id="role" name="role" defaultValue={initial?.role} placeholder="Inbox triage" required maxLength={60} />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-medium">Colour</legend>
            <div className="flex gap-2">
              {TONES.map((t) => (
                <label key={t} className="cursor-pointer">
                  <input type="radio" name="tone" value={t} checked={tone === t} onChange={() => setTone(t)} className="peer sr-only" />
                  <span
                    className="block size-8 rounded-[9px] ring-offset-2 ring-offset-[color:var(--bg)] transition-shadow peer-checked:ring-2 peer-checked:ring-[color:var(--text)] peer-focus-visible:ring-2 peer-focus-visible:ring-[color:var(--focus)]"
                    style={{ background: `var(--tone-${t})` }}
                    aria-label={t}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-col gap-4">
          <Field label="Model key" htmlFor="modelKeyId" hint={keys.length ? "The agent's work is billed to this key" : "Add a key in Keys first. The agent will wait until it has one"}>
            <Select
              id="modelKeyId"
              name="modelKeyId"
              value={keyId}
              onChange={(e) => {
                setKeyId(e.target.value);
                const p = keys.find((k) => k.id === e.target.value)?.provider;
                const first = PROVIDERS.find((x) => x.id === p)?.models[0]?.id;
                if (first) setModel(first);
              }}
            >
              {keys.length ? null : <option value="">No key yet</option>}
              {keys.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label} ··{k.last4}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Model" htmlFor="model" hint="Pick one or type any model id your provider offers">
            <Input id="model" name="model" list="models" value={model} onChange={(e) => setModel(e.target.value)} required spellCheck={false} className="font-mono text-[13px]" />
            <datalist id="models">
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </datalist>
          </Field>
        </div>
      </div>

      <Field label="Instructions" htmlFor="instructions" hint="What the agent does, how it writes, and what it should never do">
        <Textarea id="instructions" name="instructions" defaultValue={initial?.instructions} rows={9} required className="font-mono text-[13px] leading-[20px]" />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[13px] font-medium">Apps it may use</legend>
        <p className="-mt-1 text-[13px] text-muted">It acts only through connections a person made and shared. Sends, posts and deletes always come back as drafts.</p>
        <div className="flex flex-wrap gap-2">
          {[...TOOLKITS.map((t) => ({ slug: t.slug, name: t.name })), ...extra.map((s) => ({ slug: s, name: s }))].map((t) => {
            const on = toolkits.includes(t.slug);
            return (
              <label
                key={t.slug}
                className={cx(
                  "flex h-8 cursor-pointer items-center rounded-lg border px-3 text-[13px] transition-colors",
                  on ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong text-text-2 hover:bg-raised",
                )}
              >
                <input
                  type="checkbox"
                  name="toolkits"
                  value={t.slug}
                  checked={on}
                  onChange={() => setToolkits((cur) => (on ? cur.filter((x) => x !== t.slug) : [...cur, t.slug]))}
                  className="sr-only"
                />
                {t.name}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex items-center gap-3 border-t border-line pt-6">
        <Submit>{submitLabel}</Submit>
      </div>
    </ActionForm>
  );
}
