import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { workspaceCtx } from "@/lib/workspace";
import { composioKeySource } from "@/lib/integrations";
import { TOOLKITS, toolkitName } from "@/lib/catalog";
import { Avatar, Card, Meta, Page, PageHeader, Section, StatusDot, timeAgo } from "@/components/ui";
import { Submit } from "@/components/forms";
import { ConnectionRow, CustomToolkit } from "./client";
import { AppIcon } from "@/components/app-icon";
import { connectApp, refreshConnections } from "../../actions";

export const metadata = { title: "Apps" };

export default async function ConnectionsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await workspaceCtx(slug);
  const { workspace, user } = ctx;
  const db = await getDb();
  const rows = await db
    .select({ c: schema.connections, owner: schema.users.name })
    .from(schema.connections)
    .innerJoin(schema.users, eq(schema.users.id, schema.connections.ownerUserId))
    .where(eq(schema.connections.workspaceId, workspace.id))
    .orderBy(desc(schema.connections.createdAt));
  const source = composioKeySource(workspace);
  const hasPending = rows.some((r) => r.c.status === "pending");
  const mine = new Set(rows.filter((r) => r.c.ownerUserId === user.id && r.c.status === "active").map((r) => r.c.toolkit));
  const categories = [...new Set(TOOLKITS.map((t) => t.category))];

  return (
    <Page>
      <PageHeader
        title="Apps"
        description="Each connection belongs to the person who made it. Keep it to yourself, so agents use it only when you ask them, or share it so any agent with that app can use it."
        actions={
          hasPending ? (
            <form action={refreshConnections.bind(null, workspace.id)}>
              <Submit variant="secondary">Check pending</Submit>
            </form>
          ) : null
        }
      />

      {!source ? (
        <Card className="flex flex-col gap-2 p-5">
          <p className="font-medium">Add a Composio key to connect apps</p>
          <p className="text-[14px] text-text-2">
            Crewvo reaches 1,000+ apps through Composio. Paste a key from your Composio account in{" "}
            <Link href={`/w/${slug}/keys`} className="underline underline-offset-4">
              Keys
            </Link>
            . The Composio free tier covers 100,000 tool calls a month.
          </p>
        </Card>
      ) : null}

      {rows.length ? (
        <Section title="Connected">
          <Card className="divide-y divide-[color:var(--line)]">
            {rows.map(({ c, owner }) => (
              <ConnectionRow
                key={c.id}
                workspaceId={workspace.id}
                id={c.id}
                name={toolkitName(c.toolkit)}
                app={c.toolkit}
                status={c.status}
                access={c.access}
                owner={c.ownerUserId === user.id ? "You" : owner}
                canEdit={c.ownerUserId === user.id || ctx.role !== "member"}
                since={timeAgo(c.createdAt)}
              />
            ))}
          </Card>
        </Section>
      ) : null}

      <Section title="Connect an app" description="You will sign in on the app's own page, then come back here.">
        <div className="flex flex-col gap-6">
          {categories.map((cat) => (
            <div key={cat} className="flex flex-col gap-2">
              <p className="text-[12px] font-medium text-muted">{cat}</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {TOOLKITS.filter((t) => t.category === cat).map((t) => (
                  <Card key={t.slug} className="flex h-14 items-center gap-3 px-4">
                    <AppIcon app={t.slug} size={36} />
                    <span className="flex-1 text-[14px]">{t.name}</span>
                    {mine.has(t.slug) ? (
                      <span className="flex items-center gap-2 text-[13px] text-text-2">
                        <StatusDot tone="positive" />
                        Connected
                      </span>
                    ) : (
                      <form action={connectApp.bind(null, workspace.id, t.slug)}>
                        <Submit variant="secondary" size="sm" disabled={!source}>
                          Connect
                        </Submit>
                      </form>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          ))}
          <CustomToolkit workspaceId={workspace.id} disabled={!source} />
          <Meta>Any Composio toolkit slug works, for example airtable, zendesk or shopify.</Meta>
        </div>
      </Section>
    </Page>
  );
}
