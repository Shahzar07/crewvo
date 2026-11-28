import { requireUser } from "@/lib/auth";
import { AuthScene, AuthSceneBand } from "@/components/auth/scene";
import { Onboarding } from "./flow";

export const metadata = { title: "Set up your workspace" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const user = await requireUser();
  const { plan } = await searchParams;
  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-2">
      <AuthScene />
      <AuthSceneBand />
      <div className="relative flex min-h-[calc(100dvh-168px)] justify-center px-5 py-10 lg:min-h-dvh lg:items-center lg:px-12">
        <div className="grain pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative w-full max-w-[440px]">
          <Onboarding
            firstName={user.name.split(" ")[0] || ""}
            initialPlan={plan === "starter" || plan === "team" || plan === "agency" ? plan : "free"}
          />
        </div>
      </div>
    </div>
  );
}
