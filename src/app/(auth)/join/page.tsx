import Link from "next/link";
import { redirect } from "next/navigation";
import { Field, Input } from "@/components/ui";
import { Submit } from "@/components/forms";

export const metadata = { title: "Join your team" };

async function join(data: FormData) {
  "use server";
  const raw = String(data.get("invite") ?? "").trim();
  // Accept a full invite link (…/invite/<token>) or just the code.
  const token = raw.match(/invite\/([A-Za-z0-9_-]{10,})/)?.[1] ?? raw.match(/^[A-Za-z0-9_-]{10,}$/)?.[0];
  redirect(token ? `/invite/${token}` : "/join?invalid=1");
}

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return (
    <div className="flex flex-col items-center gap-5">
      <form
        action={join}
        className="flex w-full flex-col gap-5 overflow-hidden rounded-[22px] border border-black/[0.06] bg-white px-7 pt-7 pb-6 shadow-[0_1px_2px_rgb(15_14_13/0.04),0_18px_48px_rgb(60_45_25/0.10)]"
      >
        <div className="flex flex-col gap-1">
          <p className="text-[16px] font-semibold">Join your team</p>
          <p className="text-[14px] text-text-2">Paste the invite link a teammate sent you. It works with the email it was sent to.</p>
        </div>
        <Field label="Invite link or code" htmlFor="invite">
          <Input id="invite" name="invite" placeholder="https://crewvo.app/invite/…" className="h-11" required autoFocus />
        </Field>
        {invalid ? <p className="-mt-2 text-[13px] text-negative">That doesn&apos;t look like a Crewvo invite. Check the link and try again.</p> : null}
        <Submit size="lg" className="w-full !bg-[linear-gradient(180deg,#7a8453,#636c40)] !text-white">
          Continue
        </Submit>
      </form>
      <Link href="/signup" className="text-[14px] text-text-2 underline decoration-[color:var(--line-strong)] underline-offset-4 hover:text-text">
        Start a new workspace instead
      </Link>
    </div>
  );
}
