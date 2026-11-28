import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Envelope encryption.
 * Each workspace has its own 256-bit data key (DEK). Secrets are sealed with the DEK
 * using AES-256-GCM. The DEK itself is stored wrapped by the master key, which lives
 * outside the database (env var today; a cloud KMS key in production).
 */

let cachedMaster: Buffer | null = null;

function masterKey(): Buffer {
  if (cachedMaster) return cachedMaster;
  const fromEnv = process.env.CREWVO_MASTER_KEY;
  if (fromEnv) {
    const buf = Buffer.from(fromEnv, "base64");
    if (buf.length !== 32) throw new Error("CREWVO_MASTER_KEY must be 32 bytes, base64 encoded");
    cachedMaster = buf;
    return buf;
  }
  if (process.env.NODE_ENV === "production" && process.env.DATABASE_URL) {
    throw new Error("CREWVO_MASTER_KEY is required when running against an external database");
  }
  // Local/self-host fallback: persist a generated key next to the embedded database.
  const file = path.join(process.cwd(), ".data", "master.key");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString("base64"), { mode: 0o600 });
  cachedMaster = Buffer.from(fs.readFileSync(file, "utf8").trim(), "base64");
  return cachedMaster;
}

function seal(key: Buffer, plaintext: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, ct].map((b) => b.toString("base64")).join(".");
}

function unseal(key: Buffer, sealed: string): Buffer {
  const [iv, tag, ct] = sealed.split(".").map((p) => Buffer.from(p, "base64"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]);
}

export function newWrappedDek(): string {
  return seal(masterKey(), crypto.randomBytes(32));
}

export function encryptSecret(wrappedDek: string, secret: string): string {
  const dek = unseal(masterKey(), wrappedDek);
  return seal(dek, Buffer.from(secret, "utf8"));
}

export function decryptSecret(wrappedDek: string, sealed: string): string {
  const dek = unseal(masterKey(), wrappedDek);
  return unseal(dek, sealed).toString("utf8");
}

export function last4(secret: string): string {
  return secret.slice(-4);
}
