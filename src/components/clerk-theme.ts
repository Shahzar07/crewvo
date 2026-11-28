/** Clerk's components dressed in Crewvo's tokens, so sign-in looks like the rest of the product. */
export const clerkAppearance = {
  variables: {
    colorPrimary: "#0f0e0d",
    colorText: "#0f0e0d",
    colorTextSecondary: "#564f48",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#0f0e0d",
    colorDanger: "#c0392b",
    colorSuccess: "#2f7a45",
    fontFamily: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
    fontSize: "14px",
    borderRadius: "10px",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "!w-full !max-w-none !shadow-none !border-0 !rounded-none !bg-transparent",
    card: "!shadow-none !border-0 !p-0 !bg-transparent !rounded-none",
    header: "!hidden",
    headerTitle: "!hidden",
    headerSubtitle: "!hidden",
    socialButtonsBlockButton: "h-10 border border-[color:var(--line-strong)] shadow-none hover:bg-[color:var(--raised)]",
    formButtonPrimary: "h-11 text-[15px] font-medium shadow-none normal-case",
    formFieldInput: "h-10 shadow-none border-[color:var(--line-strong)]",
    footer: "!bg-none !bg-transparent",
    footerAction: "!bg-transparent !px-0 !justify-start",
  },
} as const;
