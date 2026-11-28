import { SignIn } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/clerk-theme";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return <SignIn routing="path" path="/login" signUpUrl="/signup" fallbackRedirectUrl="/app" appearance={clerkAppearance} />;
}
