import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/instrument-serif";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/clerk-theme";

export const metadata: Metadata = {
  title: { default: "Crewvo", template: "%s · Crewvo" },
  description:
    "A shared workspace where your team and its AI agents work in the same rooms, with memory, approvals and 1,000+ apps. Bring your own model keys and pay nothing.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141312" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('crewvo-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ClerkProvider appearance={clerkAppearance} signInUrl="/login" signUpUrl="/signup" afterSignOutUrl="/">
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
