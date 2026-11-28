import { toolkitName } from "@/lib/catalog";

/** App tiles in the style of iOS icons: the app's own colour, a rounded square, one glyph. */
const APPS: Record<string, { bg: string; fg?: string; glyph?: string }> = {
  gmail: { bg: "#EA4335", glyph: "M" },
  outlook: { bg: "#0F6CBD", glyph: "O" },
  googlecalendar: { bg: "#1A73E8", glyph: "31" },
  googledrive: { bg: "#1FA463", glyph: "D" },
  googlesheets: { bg: "#188038", glyph: "S" },
  notion: { bg: "#191919", glyph: "N" },
  slack: { bg: "#4A154B", glyph: "#" },
  whatsapp: { bg: "#25D366", glyph: "W" },
  telegram: { bg: "#229ED9", glyph: "T" },
  hubspot: { bg: "#FF7A59", glyph: "H" },
  salesforce: { bg: "#00A1E0", glyph: "S" },
  linear: { bg: "#5E6AD2", glyph: "L" },
  github: { bg: "#24292F", glyph: "G" },
  calendly: { bg: "#006BFF", glyph: "C" },
  stripe: { bg: "#635BFF", glyph: "S" },
  quickbooks: { bg: "#2CA01C", glyph: "qb" },
  linkedin: { bg: "#0A66C2", glyph: "in" },
  twitter: { bg: "#111111", glyph: "X" },
};

export function toolkitFromTool(tool: string) {
  const prefix = tool.split("_")[0]?.toLowerCase() ?? "";
  if (prefix === "google") return tool.toLowerCase().split("_").slice(0, 2).join("");
  return prefix;
}

export function AppIcon({ app, size = 24 }: { app: string; size?: number }) {
  const a = APPS[app] ?? { bg: "#8c847a", glyph: toolkitName(app).charAt(0).toUpperCase() };
  const glyph = a.glyph ?? toolkitName(app).charAt(0);
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center font-semibold text-white select-none"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.26),
        background: `linear-gradient(180deg, color-mix(in srgb, ${a.bg} 88%, white), ${a.bg})`,
        color: a.fg ?? "#fff",
        fontSize: Math.round(size * (glyph.length > 1 ? 0.4 : 0.5)),
        letterSpacing: glyph.length > 1 ? "-0.04em" : 0,
        boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.12)",
      }}
    >
      {glyph}
    </span>
  );
}
