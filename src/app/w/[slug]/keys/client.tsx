"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { ActionForm, Submit } from "@/components/forms";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { PROVIDERS } from "@/lib/catalog";
import { addKey, deleteKey, testKey } from "../../actions";

export function AddKeyForm({ workspaceId }: { workspaceId: string }) {
  const [provider, setProvider] = useState("anthropic");
  const info = PROVIDERS.find((p) => p.id === provider)!;
  return (
    <Card className="p-5">
      <ActionForm action={addKey} className="flex flex-col gap-4" resetOnOk>
        <input type="hidden" name="workspaceId" value={workspaceId} />
        <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)_minmax(0,1fr)]">
          <Field label="Provider" htmlFor="provider">
            <Select id="provider" name="provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Label" htmlFor="label">
            <Input id="label" name="label" placeholder={`${info.name} key`} maxLength={60} />
          </Field>
          <Field
            label="API key"
            htmlFor="secret"
            hint={
              <a href={info.keyUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                Where to find it
              </a>
            }
          >
            <Input id="secret" name="secret" type="password" placeholder={info.keyHint} autoComplete="off" spellCheck={false} required />
          </Field>
        </div>
        {info.needsBaseUrl || provider === "openrouter" ? (
          <Field label="Server URL" htmlFor="baseUrl">
            <Input id="baseUrl" name="baseUrl" defaultValue={info.defaultBaseUrl} className="font-mono text-[13px]" />
          </Field>
        ) : null}
        <div>
          <Submit>Save key</Submit>
        </div>
      </ActionForm>
    </Card>
  );
}

export function KeyActions({ workspaceId, keyId, canDelete }: { workspaceId: string; keyId: string; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await testKey(workspaceId, keyId);
            setResult(r.ok ? "Works" : "Failed");
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : null}
        {result ?? "Test key"}
      </Button>
      {canDelete ? (
        <Button
          size="sm"
          variant="ghost"
          aria-label="Delete key"
          onClick={() => {
            if (confirm("Delete this key? Agents using it stop working until they get another key.")) start(() => deleteKey(workspaceId, keyId));
          }}
        >
          <Trash2 className="size-4" strokeWidth={1.5} />
        </Button>
      ) : null}
    </div>
  );
}
