"use client";

import { useTransition } from "react";
import { Button, Select } from "@/components/ui";
import { removeMember, setMemberRole } from "../../actions";

export function MemberControls({ workspaceId, userId, role, name }: { workspaceId: string; userId: string; role: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label={`Role for ${name}`}
        value={role}
        disabled={pending}
        className="h-8 w-28 text-[13px]"
        onChange={(e) => start(() => setMemberRole(workspaceId, userId, e.target.value as "admin" | "member"))}
      >
        <option value="member">Member</option>
        <option value="admin">Admin</option>
      </Select>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          if (confirm(`Remove ${name} from the workspace? Their connections stop being shared.`)) start(() => removeMember(workspaceId, userId));
        }}
      >
        Remove
      </Button>
    </div>
  );
}
