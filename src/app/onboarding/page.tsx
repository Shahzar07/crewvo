import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/ui";
import { OnboardingForm } from "./form";

export const metadata = { title: "Set up your workspace" };

export default async function OnboardingPage() {
  const user = await requireUser();
  return (
    <div className="min-h-dvh">
      <header className="flex h-16 items-center px-6 sm:px-12">
        <Link href="/">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto flex max-w-[880px] flex-col gap-10 px-6 pb-24 pt-8 rise">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[12px] text-muted">Hi {user.name.split(" ")[0]}</p>
          <h1 className="text-[32px] leading-[38px] font-medium tracking-[-0.015em]">Set up your workspace</h1>
          <p className="max-w-[56ch] text-text-2">
            A workspace holds your team, its agents and their rooms. You can change every choice here later.
          </p>
        </div>
        <OnboardingForm />
      </main>
    </div>
  );
}
