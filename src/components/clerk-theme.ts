/**
 * Clerk's components dressed in Crewvo's tokens: a white card with a soft shadow, icon-only social
 * buttons in one row, an olive-green primary, and a quiet grey footer strip inside the card.
 */
export const OLIVE = "#6b7546";

export const clerkAppearance = {
  layout: {
    socialButtonsVariant: "iconButton" as const,
    socialButtonsPlacement: "top" as const,
    logoPlacement: "none" as const,
  },
  variables: {
    colorPrimary: OLIVE,
    colorText: "#0f0e0d",
    colorTextSecondary: "#564f48",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#0f0e0d",
    colorDanger: "#c0392b",
    colorSuccess: "#2f7a45",
    colorNeutral: "#0f0e0d",
    fontFamily: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
    fontSize: "14px",
    borderRadius: "10px",
  },
  elements: {
    rootBox: "!w-full",
    cardBox:
      "!w-full !max-w-none !rounded-[22px] !border !border-black/[0.06] !shadow-[0_1px_2px_rgb(15_14_13/0.04),0_18px_48px_rgb(60_45_25/0.10)] !overflow-hidden",
    card: "!shadow-none !border-0 !rounded-none !px-7 !pt-7 !pb-6 !gap-6",
    header: "!hidden",
    socialButtons: "!grid !grid-cols-3 !gap-2",
    socialButtonsIconButton: "!h-11 !w-full !rounded-[10px] !border !border-black/10 !shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:!bg-[#f6f4f1]",
    dividerText: "!text-[13px] !text-[#8c847a]",
    formFieldLabel: "!text-[14px] !font-medium !text-[#0f0e0d]",
    formFieldHintText: "!text-[12px]",
    formFieldInput:
      "!h-11 !rounded-[10px] !border !border-solid !border-black/10 !bg-white !px-3.5 !shadow-[0_1px_2px_rgb(0_0_0/0.04)] !text-[15px] focus:!border-[#6b7546] focus:!shadow-[0_0_0_3px_rgb(107_117_70/0.15)]",
    formButtonPrimary:
      "!h-11 !rounded-[10px] !text-[15px] !font-semibold !normal-case !shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_1px_2px_rgb(0_0_0/0.12)] !bg-[linear-gradient(180deg,#7a8453,#636c40)] hover:!brightness-105",
    footer: "!bg-[#f5f3ef] !bg-none !border-t !border-black/[0.06]",
    footerAction: "!py-3",
    footerActionText: "!text-[14px] !text-[#564f48]",
    footerActionLink: "!text-[14px] !font-semibold !text-[#4f7a2a] hover:!text-[#3d6020]",
    identityPreviewEditButton: "!text-[#4f7a2a]",
    formResendCodeLink: "!text-[#4f7a2a]",
    otpCodeFieldInput: "!h-12 !rounded-[10px] !border-black/10",
  },
} as const;
