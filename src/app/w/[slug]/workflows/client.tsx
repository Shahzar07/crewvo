"use client";

import { useTransition } from "react";
import { Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { deleteWorkflow, runWorkflowNow, toggleWorkflow } from "../../actions";

export function WorkflowControls({ workspaceId, id, enabled, manual }: { workspaceId: string; id: string; enabled: boolean; manual: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 items-center gap-1">
      {!manual ? (
        <label className="mr-2 flex cursor-pointer items-center gap-2 text-[13px] text-text-2">
          <input
            type="checkbox"
            role="switch"
            checked={enabled}
            disabled={pending}
            onChange={(e) => start(() => toggleWorkflow(workspaceId, id, e.target.checked))}
            className="peer sr-only"
          />
          <span className="relative h-5 w-9 rounded-full bg-raised-2 transition-colors peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-[color:var(--focus)] after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" />
          {enabled ? "On" : "Paused"}
        </label>
      ) : null}
      <Button size="sm" disabled={pending} onClick={() => start(() => runWorkflowNow(workspaceId, id))}>
        {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : <Play className="size-4" strokeWidth={1.5} />}
        Run now
      </Button>
      <Button
        size="sm"
        variant="ghost"
        aria-label="Delete workflow"
        disabled={pending}
        onClick={() => {
          if (confirm("Delete this workflow and its run history?")) start(() => deleteWorkflow(workspaceId, id));
        }}
      >
        <Trash2 className="size-4" strokeWidth={1.5} />
      </Button>
    </div>
  );
}
