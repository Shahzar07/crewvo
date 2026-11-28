import { AuthScene, AuthSceneBand } from "@/components/auth/scene";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-2">
      <AuthScene />
      <AuthSceneBand />
      <div className="relative flex min-h-[calc(100dvh-168px)] items-center justify-center px-5 py-10 lg:min-h-dvh lg:px-12">
        <div className="grain pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative w-full max-w-[400px]">
          <h1 className="rise mb-8 font-serif text-[clamp(40px,4.4vw,56px)] leading-[1.02] tracking-[-0.01em]">
            Your team and its agents,
            <br />
            <em className="text-[color:var(--muted)]">at one table.</em>
          </h1>
          <div className="rise" style={{ animationDelay: "80ms" }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
