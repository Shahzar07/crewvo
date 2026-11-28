import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";

/**
 * Illustrated portraits (DiceBear "Notionists" by Zoish, CC0 1.0), generated on the server
 * from a seed so every person and agent has a stable face without uploading anything.
 */
const BACKGROUNDS: Record<string, string> = {
  person: "ece7df",
  sage: "d9e4d6",
  clay: "f1d6c8",
  slate: "d6dde8",
  ochre: "efe0bd",
  plum: "e6d6e3",
  teal: "cfe3e0",
};

export async function GET(req: Request, { params }: { params: Promise<{ seed: string }> }) {
  const { seed } = await params;
  const tone = new URL(req.url).searchParams.get("tone") ?? "person";
  const svg = createAvatar(notionists, {
    seed: decodeURIComponent(seed),
    backgroundColor: [BACKGROUNDS[tone] ?? BACKGROUNDS.person],
    scale: 110,
  }).toString();
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
