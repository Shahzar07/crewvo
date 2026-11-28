import crypto from "node:crypto";

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("base64url")}`;
}

export function token(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

let counter = 0;
/** Monotonic sequence for ordering messages inside a room. */
export function nextSeq(): number {
  counter = (counter + 1) % 1000;
  return Date.now() * 1000 + counter;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .slice(0, 40) || "workspace"
  );
}

export function handleFrom(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "agent";
}
