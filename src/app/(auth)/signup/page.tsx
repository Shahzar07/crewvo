import Link from "next/link";
import { ActionForm, Submit } from "@/components/forms";
import { Field, Input } from "@/components/ui";
import { signup } from "../actions";

export const metadata = { title: "Create your workspace" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">Start free</h1>
        <p className="text-text-2">No card. You bring your own model key, so the free plan stays free.</p>
      </div>
      <ActionForm action={signup} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Your name" htmlFor="name">
          <Input id="name" name="name" autoComplete="name" required />
        </Field>
        <Field label="Work email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters">
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
        <Submit size="lg" className="mt-2 w-full">
          Create account
        </Submit>
      </ActionForm>
      <p className="text-[14px] text-text-2">
        Already have an account?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-text underline decoration-line-strong underline-offset-4 hover:decoration-current">
          Log in
        </Link>
      </p>
    </div>
  );
}
