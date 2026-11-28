"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createWorkspace } from "@/lib/setup";
import { PROVIDERS } from "@/lib/catalog";
import type { FormState } from "@/components/forms";

const input = z.object({
  name: z.string().trim().min(1, "Name your workspace").max(60),
  templates: z.array(z.string()).max(3, "The free plan holds 3 agents. Pick up to 3"),
  provider: z.enum(PROVIDERS.map((p) => p.id) as [string, ...string[]]).optional(),
  secret: z.string().trim().max(500).optional(),
});

export async function createWorkspaceAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = input.safeParse({
    name: data.get("name"),
    templates: data.getAll("templates").map(String),
    provider: data.get("provider") || undefined,
    secret: data.get("secret") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { workspace, general } = await createWorkspace(user.id, {
    name: parsed.data.name,
    templates: parsed.data.templates,
    key: parsed.data.secret && parsed.data.provider ? { provider: parsed.data.provider, secret: parsed.data.secret } : null,
  });
  redirect(`/w/${workspace.slug}/r/${general.id}`);
}
