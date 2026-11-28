"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refreshes server components when approvals or rooms change elsewhere. */
export function WorkspaceLive({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  useEffect(() => {
    const es = new EventSource(`/api/workspaces/${workspaceId}/events`);
    let t: ReturnType<typeof setTimeout> | undefined;
    es.onmessage = () => {
      clearTimeout(t);
      t = setTimeout(() => router.refresh(), 250);
    };
    return () => {
      clearTimeout(t);
      es.close();
    };
  }, [workspaceId, router]);
  return null;
}
