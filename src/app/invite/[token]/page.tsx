import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { ButtonLink, Logo } from "@/components/ui";
import { Submit } from "@/components/forms";
import { audit } from "@/lib/workspace";

export const metadata = { title: "Join a workspace" };

async function accept(token: string) {
  "use server";
  const user = await currentUser();
  if (!user) redirect(`/login?redirect_url=/invite/${token}`);
  const db = await getDb();
  const [invite] = await db.select().from(schema.invites).where(and(eq(schema.invites.token, token), isNull(schema.invites.acceptedAt))).limit(1);
  if (!invite || invite.email !== user.email) redirect(`/invite/${token}`);
  await db.insert(schema.members).values({ workspaceId: invite.workspaceId, userId: user.id, role: invite.role }).onConflictDoNothing();
  await db.update(schema.invites).set({ acceptedAt: new Date() }).where(eq(schema.invites.id, invite.id));
  await audit(invite.workspaceId, "user", user.id, "member.joined", user.email);
  const [ws] = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, invite.workspaceId)).limit(1);
  redirect(`/w/${ws.slug}`);
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  const [row] = await db
    .select({ invite: schema.invites, workspace: schema.workspaces.name, inviter: schema.users.name })
    .from(schema.invites)
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.invites.workspaceId))
    .innerJoin(schema.users, eq(schema.users.id, schema.invites.invitedBy))
    .where(eq(schema.invites.token, token))
    .limit(1);
  const user = await currentUser();

  let body: React.ReactNode;
  if (!row || row.invite.acceptedAt) {
    body = (
      <>
        <h1 className="text-[28px] leading-[34px] font-medium">This invite is no longer valid</h1>
        <p className="text-text-2">Ask whoever sent it for a new link.</p>
      </>
    );
  } else if (!user) {
    body = (
      <>
        <h1 className="text-[28px] leading-[34px] font-medium">Join {row.workspace}</h1>
        <p className="text-text-2">
          {row.inviter} invited {row.invite.email}. Create an account with that email, or log in.
        </p>
        <div className="flex gap-2">
          <ButtonLink href={`/signup?redirect_url=/invite/${token}`} variant="primary">
            Create account
          </ButtonLink>
          <ButtonLink href={`/login?redirect_url=/invite/${token}`}>Log in</ButtonLink>
        </div>
      </>
    );
  } else if (user.email !== row.invite.email) {
    body = (
      <>
        <h1 className="text-[28px] leading-[34px] font-medium">This invite is for {row.invite.email}</h1>
        <p className="text-text-2">You are logged in as {user.email}. Log in with the invited email to join.</p>
      </>
    );
  } else {
    body = (
      <>
        <h1 className="text-[28px] leading-[34px] font-medium">Join {row.workspace}</h1>
        <p className="text-text-2">{row.inviter} invited you. You will see its public rooms and agents straight away.</p>
        <form action={accept.bind(null, token)}>
          <Submit size="lg">Join workspace</Submit>
        </form>
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 py-6">
      <Link href="/">
        <Logo />
      </Link>
      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-4 rise">{body}</div>
    </div>
  );
}
