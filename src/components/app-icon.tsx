import { toolkitName } from "@/lib/catalog";
import { BRAND_ICONS } from "@/lib/brand-icons";

/**
 * App tiles in the manner of iOS icons: a white rounded square with the app's own mark in
 * its own colour. Brands that are not in simple-icons get their initial in their colour.
 */
const FALLBACK: Record<string, { hex: string; glyph: string }> = {
  outlook: { hex: "0F6CBD", glyph: "O" },
  slack: { hex: "611F69", glyph: "#" },
  salesforce: { hex: "00A1E0", glyph: "S" },
  linkedin: { hex: "0A66C2", glyph: "in" },
  openai: { hex: "0F0E0D", glyph: "AI" },
  groq: { hex: "F55036", glyph: "g" },
};

// Very dark marks read as black on white; keep them but soften pure black slightly.
const ink = (hex: string) => (hex === "000000" || hex === "181717" || hex === "191919" ? "#1c1b19" : `#${hex}`);

export function toolkitFromTool(tool: string) {
  const parts = tool.toLowerCase().split("_");
  if (parts[0] === "google" && parts[1]) return `google${parts[1]}`;
  return parts[0] ?? "";
}

export function AppIcon({ app, size = 24, className }: { app: string; size?: number; className?: string }) {
  const icon = BRAND_ICONS[app];
  const fb = FALLBACK[app] ?? { hex: "8C847A", glyph: toolkitName(app).charAt(0).toUpperCase() };
  const radius = Math.round(size * 0.28);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center bg-white select-none ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        boxShadow: "0 0 0 0.5px rgb(15 14 13 / 0.12), 0 1px 2px rgb(15 14 13 / 0.08)",
      }}
    >
      {icon ? (
        <svg viewBox="0 0 24 24" width={Math.round(size * 0.58)} height={Math.round(size * 0.58)} fill={ink(icon.hex)} role="img">
          <path d={icon.path} />
        </svg>
      ) : (
        <span
          className="font-bold"
          style={{ color: `#${fb.hex}`, fontSize: Math.round(size * (fb.glyph.length > 1 ? 0.4 : 0.52)), letterSpacing: fb.glyph.length > 1 ? "-0.04em" : 0 }}
        >
          {fb.glyph}
        </span>
      )}
    </span>
  );
}

/** A short row of overlapping app tiles, e.g. the apps an agent may use. */
export function AppStack({ apps, size = 20, max = 5 }: { apps: string[]; size?: number; max?: number }) {
  const shown = apps.slice(0, max);
  return (
    <span className="inline-flex items-center" title={apps.map(toolkitName).join(", ")}>
      {shown.map((a, i) => (
        <span key={a} className="rounded-[7px] ring-2 ring-[color:var(--card)]" style={{ marginLeft: i ? -Math.round(size * 0.22) : 0, zIndex: shown.length - i }}>
          <AppIcon app={a} size={size} />
        </span>
      ))}
      {apps.length > max ? <span className="ml-1.5 font-mono text-[11px] text-muted">+{apps.length - max}</span> : null}
    </span>
  );
}
