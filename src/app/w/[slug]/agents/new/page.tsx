import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { Page, PageHeader } from "@/components/ui";
import { AgentForm } from "@/components/agent-form";
import { createAgent } from "../../../actions";

export const metadata = { title: "New agent" };

export default async function NewAgentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const keys = await db
    .select({ id: schema.modelKeys.id, label: schema.modelKeys.label, provider: schema.modelKeys.provider, last4: schema.modelKeys.last4 })
    .from(schema.modelKeys)
    .where(eq(schema.modelKeys.workspaceId, workspace.id));
  return (
    <Page className="max-w-[920px]">
      <PageHeader title="New agent" description="Write it like a job description for a capable new hire." />
      <AgentForm
        action={createAgent}
        workspaceId={workspace.id}
        keys={keys}
        submitLabel="Create agent"
        initial={{
          instructions:
            "You help the team with …\n- Keep replies short and specific.\n- Ask one clear question when something is missing.\n- Anything that leaves the workspace is sent as a draft for a person to approve.",
        }}
      />
    </Page>
  );
}
