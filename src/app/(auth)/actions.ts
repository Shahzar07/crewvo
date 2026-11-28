"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { newId } from "@/lib/ids";
import type { FormState } from "@/components/forms";

const safeNext = (next: unknown) => (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null);

const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(200),
});

export async function signup(_: FormState, data: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  const existing = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, parsed.data.email)).limit(1);
  if (existing[0]) return { error: "An account with this email already exists. Log in instead" };
  const id = newId("usr");
  await db.insert(schema.users).values({ id, email: parsed.data.email, name: parsed.data.name, passwordHash: hashPassword(parsed.data.password) });
  await createSession(id);
  redirect(safeNext(data.get("next")) ?? "/onboarding");
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "That email and password do not match" };
  await createSession(user.id);
  redirect(safeNext(data.get("next")) ?? "/app");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
