import Link from "next/link";
import { ActionForm, Submit } from "@/components/forms";
import { Field, Input } from "@/components/ui";
import { login } from "../actions";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">Log in</h1>
        <p className="text-text-2">Your rooms and agents are where you left them.</p>
      </div>
      <ActionForm action={login} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Submit size="lg" className="mt-2 w-full">
          Log in
        </Submit>
      </ActionForm>
      <p className="text-[14px] text-text-2">
        New here?{" "}
        <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-text underline decoration-line-strong underline-offset-4 hover:decoration-current">
          Create a free workspace
        </Link>
      </p>
    </div>
  );
}
