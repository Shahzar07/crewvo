import "server-only";
import { redirect } from "next/navigation";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb, schema } from "./db";
import { newId } from "./ids";
import type { User } from "./db/schema";

/**
 * Authentication is Clerk. Crewvo keeps its own `users` row per person (internal id, name,
 * email) so workspaces, rooms and audit logs never depend on Clerk ids directly.
 * The first time a Clerk user is seen, they are linked to an existing row with the same
 * verified email, or a new row is created.
 */
export const currentUser = cache(async (): Promise<User | null> => {
  const { userId } = await auth();
  if (!userId) return null;
  const db = await getDb();

  const [linked] = await db.select().from(schema.users).where(eq(schema.users.clerkId, userId)).limit(1);
  if (linked) return linked;

  const clerk = await clerkClient();
  const cu = await clerk.users.getUser(userId);
  const primary = cu.emailAddresses.find((e) => e.id === cu.primaryEmailAddressId) ?? cu.emailAddresses[0];
  const email = primary?.emailAddress?.toLowerCase();
  if (!email) return null;
  const verified = primary?.verification?.status === "verified";
  const name = [cu.firstName, cu.lastName].filter(Boolean).join(" ") || cu.username || email.split("@")[0];

  const [byEmail] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (byEmail && verified && !byEmail.clerkId) {
    const [updated] = await db.update(schema.users).set({ clerkId: userId }).where(eq(schema.users.id, byEmail.id)).returning();
    return updated;
  }
  if (byEmail) return null; // the email belongs to another account; do not merge unverified identities

  const [created] = await db
    .insert(schema.users)
    .values({ id: newId("usr"), clerkId: userId, email, name })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [raced] = await db.select().from(schema.users).where(eq(schema.users.clerkId, userId)).limit(1);
  return raced ?? null;
});

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
