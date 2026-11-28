"use client";

import { useFormStatus } from "react-dom";
import { useActionState, useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass } from "./ui";

export function Submit({
  children,
  variant = "primary",
  size = "md",
  className,
  pendingLabel,
  ...props
}: ComponentProps<"button"> & {
  variant?: "primary" | "accent" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || props.disabled} className={buttonClass(variant, size, className)} {...props}>
      {pending ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export type FormState = { error?: string; ok?: string } | null;

/** A form bound to a server action that returns { error } or { ok }. */
export function ActionForm({
  action,
  children,
  className,
  resetOnOk,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  resetOnOk?: boolean;
}) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <form ref={ref} action={run} className={className}>
      {children}
      {state?.error ? (
        <p role="alert" className="text-[13px] text-negative">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? <p className="text-[13px] text-positive">{state.ok}</p> : null}
    </form>
  );
}
