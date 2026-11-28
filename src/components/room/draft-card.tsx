"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, PenLine, X } from "lucide-react";
import { Avatar, cx, timeAgo } from "../ui";
import { AppIcon, toolkitFromTool } from "../app-icon";
import { decide } from "@/app/w/actions";
import { toolkitName } from "@/lib/catalog";
import { actionTitle } from "@/lib/approval-text";
import type { ApprovalDTO } from "@/lib/types";

const BODY_KEYS = ["body", "text", "message", "content", "description"];
const TO_KEYS = ["recipient_email", "to", "email", "channel", "phone_number", "recipient"];
const CC_KEYS = ["cc", "bcc"];
const SUBJECT_KEYS = ["subject", "title", "summary", "name"];

function pick(args: Record<string, unknown>, keys: string[]) {
  for (const k of keys) if (args[k] !== undefined && args[k] !== "" && args[k] !== null) return { key: k, value: args[k] };
  return null;
}
const asText = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : JSON.stringify(v));

/**
 * An outbound action, shown the way it will arrive (the preview), and the decision
 * about it (the approval bar). Nothing leaves the workspace until someone approves.
 */
export function DraftCard({
  workspaceId,
  approval,
  agentName,
  agentTone,
  fallbackBody,
}: {
  workspaceId: string;
  approval?: ApprovalDTO;
  agentName: string;
  agentTone?: string;
  fallbackBody: string;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [state, setState] = useState({
    status: approval?.status ?? "pending",
    by: approval?.decidedByName ?? null,
    at: approval?.decidedAt ?? null,
    error: approval?.error ?? null,
  });
  const [error, setError] = useState<string | null>(null);

  const args = approval?.args ?? {};
  const body = pick(args, BODY_KEYS);
  const to = pick(args, TO_KEYS);
  const cc = pick(args, CC_KEYS);
  const subject = pick(args, SUBJECT_KEYS);
  const [draft, setDraft] = useState(body ? asText(body.value) : fallbackBody);
  const app = approval ? toolkitFromTool(approval.tool) : "gmail";
  const verb = approval ? approval.tool.split("_").slice(1).join(" ").toLowerCase() : "send";

  const act = (decision: "approve" | "reject") =>
    start(async () => {
      setError(null);
      try {
        const edits = editing && body ? { [body.key]: draft } : undefined;
        const res = await decide(workspaceId, approval!.id, decision, edits);
        if (res) setState({ status: res.status, by: "You", at: new Date().toISOString(), error: null });
        setEditing(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      }
    });

  const settled = state.status !== "pending";
  const headerStatus = { pending: "Draft", approved: "Sent", rejected: "Not sent", failed: "Failed" }[state.status] ?? state.status;

  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2">
      {/* Preview */}
      <div className="overflow-hidden rounded-[18px] border border-line-strong bg-card">
        <div className="flex items-center gap-2.5 border-b border-line bg-raised/70 px-4 py-2.5">
          <AppIcon app={app} size={22} />
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{subject ? asText(subject.value) : `${toolkitName(app)} · ${verb}`}</span>
          <span className={cx("text-[13px]", state.status === "failed" ? "text-negative" : "text-muted")}>{headerStatus}</span>
        </div>

        <div className="flex flex-col gap-3 px-4 py-3.5">
          {to || cc ? (
            <dl className="grid grid-cols-[56px_minmax(0,1fr)] gap-y-1 text-[13px] leading-5">
              {to ? (
                <>
                  <dt className="text-muted">To</dt>
                  <dd className="truncate">{asText(to.value)}</dd>
                </>
              ) : null}
              {cc ? (
                <>
                  <dt className="text-muted capitalize">{cc.key}</dt>
                  <dd className="truncate">{asText(cc.value)}</dd>
                </>
              ) : null}
            </dl>
          ) : null}
          {editing ? (
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={Math.min(14, Math.max(4, draft.split("\n").length + 1))}
              className="w-full resize-y rounded-xl bg-raised px-3 py-2 text-[14px] leading-[22px] outline-none focus:ring-2 focus:ring-[color:var(--focus)]"
              autoFocus
            />
          ) : (
            <p className="text-[14px] leading-[22px] whitespace-pre-wrap">{draft || <span className="text-muted">No message body</span>}</p>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12px] text-muted">
          <Avatar name={agentName} kind="agent" tone={agentTone} size={18} />
          <span>
            Drafted by {agentName}
            {settled && state.by ? ` · ${state.status === "approved" ? "sent" : state.status === "failed" ? "tried" : "declined"} by ${state.by}` : ""}
            {state.at ? ` · ${timeAgo(state.at)}` : ""}
          </span>
          {!settled && body ? (
            <button onClick={() => setEditing((e) => !e)} className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-text-2 hover:bg-raised hover:text-text">
              <PenLine className="size-3.5" strokeWidth={1.5} />
              {editing ? "Done" : "Edit"}
            </button>
          ) : null}
        </div>
      </div>

      {/* Approval bar */}
      <div
        className={cx(
          "flex flex-col gap-3 rounded-[18px] border px-4 py-3 sm:flex-row sm:items-center",
          settled ? "border-line bg-raised/50" : "border-[color:var(--line-strong)] bg-[color:var(--cream)]",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-[14px] font-semibold">{approval ? actionTitle(approval.tool, approval.args) : "Send this message"}</span>
          <span className="flex items-center gap-1.5 text-[12px] text-muted">
            <Avatar name={agentName} kind="agent" tone={agentTone} size={16} />
            Prepared by {agentName}
          </span>
        </div>
        {!approval ? null : settled ? (
          <span
            className={cx(
              "inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-full px-3.5 text-[13px] font-medium sm:self-auto",
              state.status === "approved" && "bg-[color:var(--sage)] text-sage-ink",
              state.status === "rejected" && "bg-raised text-text-2",
              state.status === "failed" && "bg-[#f6dcd6] text-[#8a2e20]",
            )}
            title={state.error ?? undefined}
          >
            {state.status === "approved" ? <Check className="size-4" strokeWidth={2} /> : state.status === "rejected" ? <X className="size-4" strokeWidth={2} /> : null}
            {state.status === "approved" ? `Approved by ${state.by ?? "someone"}` : state.status === "rejected" ? `Declined by ${state.by ?? "someone"}` : "Couldn't send"}
          </span>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => act("reject")}
              disabled={pending}
              className="h-9 rounded-full px-4 text-[13px] font-medium text-text-2 transition-colors hover:bg-black/5 hover:text-text disabled:opacity-50"
            >
              Decline
            </button>
            <button
              onClick={() => act("approve")}
              disabled={pending}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-medium text-on-primary shadow-sm transition-[background-color,transform] hover:bg-primary-hover active:scale-[0.97] disabled:opacity-50"
            >
              {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : <Check className="size-4" strokeWidth={2} />}
              {editing ? "Save and approve" : "Approve"}
            </button>
          </div>
        )}
      </div>
      {state.status === "failed" && state.error ? <p className="px-1 text-[12px] text-negative">{state.error}</p> : null}
      {error ? <p className="px-1 text-[12px] text-negative">{error}</p> : null}
    </div>
  );
}
