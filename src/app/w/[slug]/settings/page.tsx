import { and, desc, eq, isNull } from "drizzle-orm";
import { Check } from "lucide-react";
import { getDb, schema } from "@/lib/db";
import { isAdmin, workspaceCtx } from "@/lib/workspace";
import { PLANS } from "@/lib/catalog";
import { Avatar, ButtonLink, Card, Field, Input, Meta, Page, PageHeader, Section, Select, cx, timeAgo } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { MemberControls } from "./client";
import { inviteMember, renameWorkspace, revokeInvite } from "../../actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await workspaceCtx(slug);
  const { workspace, user } = ctx;
  const admin = isAdmin(ctx);
  const db = await getDb();
  const [members, invites] = await Promise.all([
    db
      .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.members.role, since: schema.members.createdAt })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.users.id, schema.members.userId))
      .where(eq(schema.members.workspaceId, workspace.id)),
    db
      .select()
      .from(schema.invites)
      .where(and(eq(schema.invites.workspaceId, workspace.id), isNull(schema.invites.acceptedAt)))
      .orderBy(desc(schema.invites.createdAt)),
  ]);

  return (
    <Page className="max-w-[960px]">
      <PageHeader title="Settings" description="Pricing is per workspace, not per seat. Invite as many people as you like." />

      <Section title="Workspace">
        <Card className="p-5">
          <ActionForm action={renameWorkspace} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <input type="hidden" name="workspaceId" value={workspace.id} />
            <div className="flex-1">
              <Field label="Name" htmlFor="ws-name">
                <Input id="ws-name" name="name" defaultValue={workspace.name} disabled={!admin} />
              </Field>
            </div>
            {admin ? <Submit variant="secondary">Save</Submit> : null}
          </ActionForm>
        </Card>
      </Section>

      <Section title="People" description={`${members.length} ${members.length === 1 ? "member" : "members"}`}>
        <Card className="divide-y divide-[color:var(--line)]">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={m.name} kind="user" size={32} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14px]">
                  {m.name}
                  {m.id === user.id ? <span className="text-muted"> (you)</span> : null}
                </span>
                <span className="truncate text-[12px] text-muted">{m.email}</span>
              </div>
              {admin && m.role !== "owner" && m.id !== user.id ? (
                <MemberControls workspaceId={workspace.id} userId={m.id} role={m.role} name={m.name} />
              ) : (
                <span className="text-[13px] text-text-2">{m.role === "owner" ? "Owner" : m.role === "admin" ? "Admin" : "Member"}</span>
              )}
            </div>
          ))}
        </Card>

        {admin ? (
          <Card className="flex flex-col gap-4 p-5">
            <ActionForm action={inviteMember} className="flex flex-col gap-3 sm:flex-row sm:items-end" resetOnOk>
              <input type="hidden" name="workspaceId" value={workspace.id} />
              <div className="flex-1">
                <Field label="Invite by email" htmlFor="invite-email" hint="You get a link to send them. It works for that email only.">
                  <Input id="invite-email" name="email" type="email" placeholder="farah@company.com" required />
                </Field>
              </div>
              <Field label="Role" htmlFor="invite-role">
                <Select id="invite-role" name="role" defaultValue="member" className="sm:w-36">
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </Select>
              </Field>
              <Submit variant="secondary">Create invite</Submit>
            </ActionForm>
            {invites.length ? (
              <div className="flex flex-col gap-2 border-t border-line pt-4">
                <p className="text-[12px] font-medium text-muted">Pending invites</p>
                {invites.map((i) => (
                  <div key={i.id} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <span className="text-[14px]">{i.email}</span>
                    <code className="min-w-0 flex-1 truncate rounded-md bg-raised px-2 py-1 font-mono text-[12px] text-text-2">
                      {(process.env.APP_URL ?? "") + `/invite/${i.token}`}
                    </code>
                    <Meta>{timeAgo(i.createdAt)}</Meta>
                    <form action={revokeInvite.bind(null, workspace.id, i.id)}>
                      <Submit variant="ghost" size="sm">
                        Revoke
                      </Submit>
                    </form>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>
        ) : null}
      </Section>

      <Section title="Plan" description="Free stays free: models run on your own keys. Paid plans add schedules, channels, more agents and managed credits.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => {
            const current = p.id === workspace.plan;
            return (
              <Card key={p.id} className={cx("flex flex-col gap-3 p-5", current && "border-accent ring-1 ring-[color:var(--accent)]")}>
                <div className="flex items-baseline justify-between">
                  <span className="font-medium">{p.name}</span>
                  <span className="font-mono text-[13px] tabular">${p.price}/mo</span>
                </div>
                <Meta>
                  {p.agents} agents · {p.toolCalls.toLocaleString("en")} calls
                </Meta>
                <ul className="flex flex-col gap-1.5 text-[13px] text-text-2">
                  {p.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-muted" strokeWidth={1.5} />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-2">
                  {current ? (
                    <span className="text-[13px] text-accent-ink">Current plan</span>
                  ) : p.price > 0 ? (
                    <ButtonLink href={`/w/${slug}/billing`} size="sm">
                      See {p.name}
                    </ButtonLink>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      </Section>
    </Page>
  );
}
