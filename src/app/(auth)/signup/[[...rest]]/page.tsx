import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/clerk-theme";

export const metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <div className="flex flex-col items-center gap-5">
      <SignUp routing="path" path="/signup" signInUrl="/login" fallbackRedirectUrl="/onboarding" appearance={clerkAppearance} />
      <Link href="/join" className="text-[14px] text-text-2 underline decoration-[color:var(--line-strong)] underline-offset-4 hover:text-text hover:decoration-current">
        Join an existing team
      </Link>
    </div>
  );
}
