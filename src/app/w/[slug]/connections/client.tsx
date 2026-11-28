"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button, Input, Meta, Select, StatusDot } from "@/components/ui";
import { AppIcon } from "@/components/app-icon";
import { connectApp, removeConnection, setConnectionAccess } from "../../actions";

export function ConnectionRow(props: {
  workspaceId: string;
  id: string;
  name: string;
  app: string;
  status: string;
  access: string;
  owner: string;
  canEdit: boolean;
  since: string;
}) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AppIcon app={props.app} size={36} />
        <div className="flex min-w-0 flex-col">
          <span className="text-[14px] font-medium">{props.name}</span>
          <span className="flex items-center gap-2 text-[13px] text-text-2">
            <StatusDot tone={props.status === "active" ? "positive" : props.status === "failed" ? "negative" : "warning"} />
            {props.status === "active" ? "Connected" : props.status === "failed" ? "Failed or revoked" : "Waiting for sign-in"}
            <Meta>
              · {props.owner} · {props.since}
            </Meta>
          </span>
        </div>
      </div>
      <Select
        aria-label="Who can use it"
        className="h-8 w-auto text-[13px] sm:w-[220px]"
        value={props.access}
        disabled={!props.canEdit || pending}
        onChange={(e) => start(() => setConnectionAccess(props.workspaceId, props.id, e.target.value as "owner" | "workspace"))}
      >
        <option value="owner">Only when {props.owner === "You" ? "I" : props.owner} ask</option>
        <option value="workspace">Any agent with this app</option>
      </Select>
      {props.canEdit ? (
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Remove ${props.name}`}
          disabled={pending}
          onClick={() => {
            if (confirm(`Remove the ${props.name} connection? Agents lose access right away.`)) start(() => removeConnection(props.workspaceId, props.id));
          }}
        >
          <Trash2 className="size-4" strokeWidth={1.5} />
        </Button>
      ) : null}
    </div>
  );
}

export function CustomToolkit({ workspaceId, disabled }: { workspaceId: string; disabled: boolean }) {
  const [slug, setSlug] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="flex max-w-[480px] gap-2">
      <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Another app, by Composio slug" disabled={disabled} className="font-mono text-[13px]" />
      <Button disabled={disabled || !slug.trim() || pending} onClick={() => start(() => connectApp(workspaceId, slug.trim()))}>
        Connect
      </Button>
    </div>
  );
}
