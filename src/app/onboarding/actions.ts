"use server";

import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createWorkspace } from "@/lib/setup";
import { PROVIDERS } from "@/lib/catalog";
import { polarConfigured } from "@/lib/polar";
import { startCheckout } from "@/app/w/billing-actions";
import type { FormState } from "@/components/forms";

const input = z.object({
  name: z.string().trim().min(1, "Name your workspace").max(60),
  lead: z.string().min(1, "Pick a Head of Agents"),
  leadName: z.string().trim().max(40).optional(),
  team: z.array(z.string()).max(2, "The free plan holds 3 agents. Pick up to 2 more"),
  provider: z.enum(PROVIDERS.map((p) => p.id) as [string, ...string[]]).optional(),
  secret: z.string().trim().max(500).optional(),
  invites: z.array(z.string().trim().max(200)).max(20),
  plan: z.enum(["free", "starter", "team", "agency"]).default("free"),
});

export async function onboardAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = input.safeParse({
    name: data.get("name"),
    lead: data.get("lead"),
    leadName: data.get("leadName") || undefined,
    team: data.getAll("team").map(String),
    provider: data.get("provider") || undefined,
    secret: data.get("secret") || undefined,
    invites: data.getAll("invite").map(String).filter(Boolean),
    plan: data.get("plan") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const { workspace, general } = await createWorkspace(user.id, {
    name: d.name,
    templates: [d.lead, ...d.team.filter((t) => t !== d.lead)],
    leadName: d.leadName,
    key: d.secret && d.provider ? { provider: d.provider, secret: d.secret } : null,
    invites: d.invites,
    ownerName: user.name,
  });

  // A paid plan goes straight to Polar checkout; the workspace already exists on Free, so a
  // closed checkout tab never leaves anyone without a workspace.
  if (d.plan !== "free" && polarConfigured()) {
    try {
      await startCheckout(workspace.id, d.plan);
    } catch (e) {
      if (isRedirectError(e)) throw e;
      redirect(`/w/${workspace.slug}/billing`);
    }
  }
  redirect(`/w/${workspace.slug}/r/${general.id}`);
}
