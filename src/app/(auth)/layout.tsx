import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[360px] rise">{children}</div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line bg-sidebar lg:flex lg:items-center lg:justify-center">
        <div className="flex w-[420px] flex-col gap-4">
          <div className="rotate-[-2deg] rounded-xl paper p-6 shadow-lg" style={{ boxShadow: "var(--shadow-lg)" }}>
            <div className="-mx-6 -mt-6 mb-4 h-1 rounded-t-xl bg-paper-head" />
            <p className="font-mono text-[12px] text-[#6b6458]">Draft from Iris · waiting for you</p>
            <p className="mt-3 text-[15px] leading-6">
              Hi Farah, thanks for the order. The 40 units ship Thursday from Lahore and should reach Dubai by Monday. I will send tracking once it is booked.
            </p>
          </div>
          <p className="px-2 text-[14px] text-text-2">
            Agents write the email. A person sends it. Every outbound action in Crewvo waits on someone in the room.
          </p>
        </div>
      </aside>
    </div>
  );
}
