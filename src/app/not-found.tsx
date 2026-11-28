import { ButtonLink, Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-medium">Nothing here</h1>
        <p className="text-text-2">The page was moved, or you do not have access to it.</p>
      </div>
      <ButtonLink href="/app">Back to your workspace</ButtonLink>
    </div>
  );
}
