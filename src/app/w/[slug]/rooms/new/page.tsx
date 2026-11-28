import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { Avatar, Field, Input, Page, PageHeader, Select } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { createRoom } from "../../../actions";

export const metadata = { title: "New room" };

export default async function NewRoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const agents = await db
    .select()
    .from(schema.agents)
    .where(and(eq(schema.agents.workspaceId, workspace.id), isNull(schema.agents.archivedAt)));
  return (
    <Page className="max-w-[640px]">
      <PageHeader title="New room" description="A room is one shared thread for a topic, a client or a channel. Agents in it see everything said here and nothing outside it." />
      <ActionForm action={createRoom} className="flex flex-col gap-6">
        <input type="hidden" name="workspaceId" value={workspace.id} />
        <Field label="Name" htmlFor="name" hint="Lowercase, words joined with dashes">
          <Input id="name" name="name" placeholder="client-acme" required maxLength={40} autoFocus />
        </Field>
        <Field label="Topic" htmlFor="topic">
          <Input id="topic" name="topic" placeholder="Orders, delivery and invoices for Acme" maxLength={200} />
        </Field>
        <Field label="Who can see it" htmlFor="visibility">
          <Select id="visibility" name="visibility" defaultValue="public">
            <option value="public">Everyone in the workspace</option>
            <option value="private">Only people added to the room</option>
          </Select>
        </Field>
        {agents.length ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-medium">Agents in the room</legend>
            {agents.map((a) => (
              <label key={a.id} className="flex h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-raised">
                <input type="checkbox" name="agents" value={a.id} className="size-4 accent-[color:var(--accent)]" />
                <Avatar name={a.name} kind="agent" tone={a.tone} size={24} />
                <span className="text-[14px]">{a.name}</span>
                <span className="text-[13px] text-muted">{a.role}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <div className="border-t border-line pt-6">
          <Submit>Create room</Submit>
        </div>
      </ActionForm>
    </Page>
  );
}
