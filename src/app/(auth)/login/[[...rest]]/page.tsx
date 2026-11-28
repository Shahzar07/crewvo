import { SignIn } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/clerk-theme";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="display-soft text-[32px] leading-[38px]">Log in</h1>
        <p className="text-text-2">Your rooms and agents are where you left them.</p>
      </div>
      <SignIn routing="path" path="/login" signUpUrl="/signup" fallbackRedirectUrl="/app" appearance={clerkAppearance} />
    </div>
  );
}
