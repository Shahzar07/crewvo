import Link from "next/link";
import { and, count, eq, isNull } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { TEMPLATES } from "@/lib/templates";
import { plan as planInfo, toolkitName } from "@/lib/catalog";
import { Avatar, ButtonLink, Card, Meta, Page, PageHeader, Section } from "@/components/ui";
import { Submit } from "@/components/forms";
import { hireTemplate } from "../../actions";

export const metadata = { title: "Agents" };

export default async function AgentsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await workspaceCtx(slug);
  const db = await getDb();
  const agents = await db
    .select()
    .from(schema.agents)
    .where(and(eq(schema.agents.workspaceId, workspace.id), isNull(schema.agents.archivedAt)));
  const roomCounts = await db
    .select({ id: schema.roomMembers.memberId, n: count() })
    .from(schema.roomMembers)
    .where(eq(schema.roomMembers.memberType, "agent"))
    .groupBy(schema.roomMembers.memberId);
  const rooms = new Map(roomCounts.map((r) => [r.id, Number(r.n)]));
  const p = planInfo(workspace.plan);
  const full = agents.length >= p.agents;
  const hired = new Set(agents.map((a) => a.templateId));

  return (
    <Page>
      <PageHeader
        title="Agents"
        description="Agents are members of your workspace. Each has a role, instructions, its own model and memory, and only sees the rooms it joins."
        actions={
          <ButtonLink href={`/w/${slug}/agents/new`} variant="primary" aria-disabled={full} className={full ? "pointer-events-none opacity-50" : ""}>
            <Plus className="size-4" strokeWidth={1.5} />
            New agent
          </ButtonLink>
        }
      />

      {agents.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => (
            <Link key={a.id} href={`/w/${slug}/agents/${a.id}`} className="group">
              <Card className="flex h-full flex-col gap-4 p-5 transition-colors group-hover:border-line-strong">
                <div className="flex items-center gap-3">
                  <Avatar name={a.name} kind="agent" tone={a.tone} size={40} />
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium">{a.name}</span>
                    <span className="truncate text-[13px] text-text-2">{a.role}</span>
                  </div>
                </div>
                <div className="mt-auto flex flex-col gap-1">
                  <Meta>
                    @{a.handle} · {a.model}
                  </Meta>
                  <Meta>
                    {rooms.get(a.id) ?? 0} {rooms.get(a.id) === 1 ? "room" : "rooms"}
                    {a.modelKeyId ? "" : " · needs a key"}
                    {a.toolkits.length ? ` · ${a.toolkits.slice(0, 3).map(toolkitName).join(", ")}${a.toolkits.length > 3 ? "…" : ""}` : ""}
                  </Meta>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : null}

      <Section
        title="Hire from a template"
        description={full ? `Your ${p.name} plan holds ${p.agents} agents. Archive one to hire another.` : "Each template comes with instructions you can edit."}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <Card key={t.id} className="flex items-start gap-4 p-4">
              <Avatar name={t.name} kind="agent" tone={t.tone} size={36} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p>
                  <span className="font-medium">{t.name}</span> <span className="text-text-2">{t.role}</span>
                </p>
                <p className="text-[13px] text-text-2">{t.summary}</p>
                <Meta>{t.toolkits.map(toolkitName).join(" · ")}</Meta>
              </div>
              <form action={hireTemplate.bind(null, workspace.id, t.id)}>
                <Submit variant="secondary" size="sm" disabled={full}>
                  {hired.has(t.id) ? "Hire again" : "Hire"}
                </Submit>
              </form>
            </Card>
          ))}
        </div>
      </Section>
    </Page>
  );
}
