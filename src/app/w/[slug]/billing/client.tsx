"use client";

import { useOptimistic, useTransition } from "react";
import { setPayAsYouGo } from "../../billing-actions";

export function PaygToggle({ workspaceId, enabled, canEdit }: { workspaceId: string; enabled: boolean; canEdit: boolean }) {
  const [pending, start] = useTransition();
  const [on, setOn] = useOptimistic(enabled);
  return (
    <label className={`flex shrink-0 items-center gap-3 text-[14px] ${canEdit ? "cursor-pointer" : "opacity-60"}`} title={canEdit ? undefined : "Only the workspace owner can change this"}>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={on}
        disabled={!canEdit || pending}
        onChange={(e) =>
          start(async () => {
            setOn(e.target.checked);
            await setPayAsYouGo(workspaceId, e.target.checked);
          })
        }
      />
      <span className="relative h-6 w-11 rounded-full bg-raised-2 transition-colors peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-[color:var(--focus)] after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
      {on ? "On" : "Off"}
    </label>
  );
}
