"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, PenLine, X } from "lucide-react";
import { buttonClass, cx } from "../ui";
import { decide } from "@/app/w/actions";
import type { ApprovalDTO } from "@/lib/types";

const BODY_KEYS = ["body", "text", "message", "content", "description"];
const TO_KEYS = ["recipient_email", "to", "email", "channel", "phone_number"];
const SUBJECT_KEYS = ["subject", "title", "summary"];

function pick(args: Record<string, unknown>, keys: string[]) {
  for (const k of keys) if (args[k] !== undefined && args[k] !== "") return { key: k, value: args[k] };
  return null;
}

const asText = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : JSON.stringify(v));

/**
 * The index card. Agents never send anything on their own: an outbound action lands here,
 * on paper, until a person in the room approves it.
 */
export function DraftCard({
  workspaceId,
  approval,
  agentName,
  fallbackBody,
}: {
  workspaceId: string;
  approval?: ApprovalDTO;
  agentName: string;
  fallbackBody: string;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState(approval?.status ?? "pending");
  const [error, setError] = useState<string | null>(null);
  const args = approval?.args ?? {};
  const body = pick(args, BODY_KEYS);
  const to = pick(args, TO_KEYS);
  const subject = pick(args, SUBJECT_KEYS);
  const [draft, setDraft] = useState(body ? asText(body.value) : fallbackBody);

  const act = (decision: "approve" | "reject") =>
    start(async () => {
      setError(null);
      try {
        const edits = editing && body ? { [body.key]: draft } : undefined;
        const res = await decide(workspaceId, approval!.id, decision, edits);
        if (res) setStatus(res.status);
        setEditing(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      }
    });

  const settled = status !== "pending";
  const extra = Object.entries(args).filter(
    ([k]) => ![body?.key, to?.key, subject?.key].includes(k) && typeof args[k] !== "object",
  );

  return (
    <div className={cx("relative mt-1 max-w-[560px] overflow-hidden rounded-xl paper ring-1 ring-black/5", settled ? "shadow-sm" : "shadow-md")}>
      <div className="h-1 bg-paper-head" />
      <div className="flex flex-col gap-3 px-5 pb-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[12px] text-[#6b6458]">Draft from {agentName}</span>
          <Stamp status={status} />
        </div>

        {to || subject ? (
          <dl className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-3 gap-y-0 text-[14px] leading-6">
            {to ? (
              <>
                <dt className="text-[#6b6458]">To</dt>
                <dd className="truncate">{asText(to.value)}</dd>
              </>
            ) : null}
            {subject ? (
              <>
                <dt className="text-[#6b6458]">Subject</dt>
                <dd className="truncate">{asText(subject.value)}</dd>
              </>
            ) : null}
          </dl>
        ) : (
          <p className="text-[13px] leading-6 text-[#6b6458]">{approval?.summary}</p>
        )}

        {editing ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.min(14, Math.max(4, draft.split("\n").length + 1))}
            className="w-full resize-y rounded-md bg-white/60 px-2 py-0 text-[15px] leading-6 outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-[color:var(--focus)]"
            autoFocus
          />
        ) : (
          <p className="ruled whitespace-pre-wrap text-[15px] leading-6">{draft || <span className="text-[#6b6458]">No message body</span>}</p>
        )}

        {extra.length ? (
          <p className="font-mono text-[11px] leading-5 text-[#6b6458]">
            {extra
              .slice(0, 4)
              .map(([k, v]) => `${k}: ${String(v).slice(0, 40)}`)
              .join(" · ")}
          </p>
        ) : null}

        {!settled && approval ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-black/10 pt-3">
            <button onClick={() => act("approve")} disabled={pending} className={buttonClass("accent", "sm")}>
              {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : <Check className="size-4" strokeWidth={1.5} />}
              {editing ? "Save and send" : "Approve and send"}
            </button>
            {body ? (
              <button
                onClick={() => setEditing((e) => !e)}
                disabled={pending}
                className="inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-[#4a453d] transition-colors hover:bg-black/5"
              >
                <PenLine className="size-4" strokeWidth={1.5} />
                {editing ? "Stop editing" : "Edit"}
              </button>
            ) : null}
            <button
              onClick={() => act("reject")}
              disabled={pending}
              className="ml-auto inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-[#4a453d] transition-colors hover:bg-black/5"
            >
              <X className="size-4" strokeWidth={1.5} />
              Discard
            </button>
          </div>
        ) : null}
        {error ? <p className="text-[13px] text-[#b42318]">{error}</p> : null}
      </div>
    </div>
  );
}

function Stamp({ status }: { status: string }) {
  if (status === "pending") return <span className="font-mono text-[12px] text-[#6b6458]">Waiting for approval</span>;
  const map: Record<string, { label: string; color: string }> = {
    approved: { label: "Sent", color: "#1f6f52" },
    rejected: { label: "Discarded", color: "#6b6458" },
    failed: { label: "Failed", color: "#b42318" },
  };
  const s = map[status] ?? { label: status, color: "#6b6458" };
  return (
    <span
      className="-rotate-3 rounded-[4px] border-[1.5px] px-1.5 font-mono text-[11px] font-medium leading-5"
      style={{ color: s.color, borderColor: s.color }}
    >
      {s.label}
    </span>
  );
}
