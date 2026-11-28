import { SignUp } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/clerk-theme";

export const metadata = { title: "Create your workspace" };

export default function SignupPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="display-soft text-[32px] leading-[38px]">Start free</h1>
        <p className="text-text-2">No card. You bring your own model key, so the free plan stays free.</p>
      </div>
      <SignUp routing="path" path="/signup" signInUrl="/login" fallbackRedirectUrl="/onboarding" appearance={clerkAppearance} />
    </div>
  );
}
