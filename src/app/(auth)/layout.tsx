import Link from "next/link";
import { Logo } from "@/components/ui";
import { Msg, PaperDraft } from "@/components/landing/mocks";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[380px] rise">{children}</div>
        </div>
      </div>
      <aside className="relative m-3 hidden overflow-hidden rounded-[28px] bg-sage lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="grain absolute inset-0 opacity-80" aria-hidden />
        <p className="display relative max-w-[14ch] text-[44px] leading-[1.02]">
          Agents draft.
          <br />
          <span className="text-sage-ink">People send.</span>
        </p>
        <div className="relative flex flex-col gap-4 rounded-[20px] bg-bg p-5 shadow-lg">
          <Msg name="Iris" kind="agent" tone="slate" role="Inbox triage">
            Farah asked for the dispatch dates, so I drafted the reply.
          </Msg>
          <div className="pl-10">
            <PaperDraft from="Iris" to="procurement@almasa.ae" subject="Re: Order 2231" body="Hi Khalid, 40 units leave Karachi on the 6th and reach Jebel Ali by the 12th." />
          </div>
        </div>
      </aside>
    </div>
  );
}
