import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

const scryptAsync = promisify(scrypt);
const COOKIE = "mandara_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export const OWNER_STORY_ID = "00000000-0000-0000-0000-000000000001";

const ENV_PASSWORD = process.env.MANDARA_OWNER_PASSWORD?.trim() ?? "";
const ENV_HASH = process.env.MANDARA_OWNER_PASSWORD_HASH?.trim() ?? "";

export type OwnerSession = {
  id: string;
  label: string;
};

async function configValue(key: string): Promise<string | null> {
  const rows = await sql<{ value: string }>("select value from site_config where key = $1", [key]);
  return rows[0]?.value ?? null;
}

async function setConfig(key: string, value: string): Promise<void> {
  await sql(
    `insert into site_config (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = $2, updated_at = now()`,
    [key, value],
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, 32)) as Buffer;
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hex] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hex) return false;
  const hash = (await scryptAsync(password, salt, 32)) as Buffer;
  const expected = Buffer.from(hex, "hex");
  if (hash.length !== expected.length) return false;
  return timingSafeEqual(hash, expected);
}

async function storedPasswordHash(): Promise<string | null> {
  if (ENV_HASH) return ENV_HASH;
  const fromDb = await configValue("owner_password_hash");
  return fromDb;
}

/** True when a password is configured (env or database). */
export async function ownerPasswordConfigured(): Promise<boolean> {
  if (ENV_PASSWORD || ENV_HASH) return true;
  const hash = await configValue("owner_password_hash");
  return Boolean(hash);
}

export async function verifyOwnerPassword(password: string): Promise<boolean> {
  if (ENV_PASSWORD) {
    if (password.length !== ENV_PASSWORD.length) return false;
    return timingSafeEqual(Buffer.from(password), Buffer.from(ENV_PASSWORD));
  }
  const hash = await storedPasswordHash();
  if (!hash) return false;
  return verifyPassword(password, hash);
}

export async function setOwnerPassword(password: string): Promise<void> {
  if (ENV_PASSWORD || ENV_HASH) {
    throw new Error("Password is set by environment; change MANDARA_OWNER_PASSWORD on the host.");
  }
  if (password.length < 8) throw new Error("Use at least 8 characters.");
  await setConfig("owner_password_hash", await hashPassword(password));
}

export async function getCurrentOwner(): Promise<OwnerSession | null> {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (!sessionId) return null;
  const rows = await sql<{ id: string }>(
    `select id from owner_sessions where id = $1 and expires_at > now()`,
    [sessionId],
  );
  if (!rows[0]) return null;
  return { id: rows[0].id, label: "Trent" };
}

/** @deprecated Use getCurrentOwner — kept for gradual refactors. */
export async function getCurrentManager(): Promise<OwnerSession | null> {
  return getCurrentOwner();
}

export async function openSession(): Promise<void> {
  const id = randomBytes(32).toString("hex");
  await sql(`insert into owner_sessions (id, expires_at) values ($1, now() + interval '30 days')`, [id]);
  const jar = await cookies();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (sessionId) {
    await sql("delete from owner_sessions where id = $1", [sessionId]);
  }
  jar.delete({ name: COOKIE, path: "/" });
}

export async function ownerStoryManagerId(): Promise<string> {
  const fromDb = await configValue("owner_id");
  return fromDb ?? OWNER_STORY_ID;
}

/** Legacy manager table count — used only to block old multi-desk setup. */
export async function managerCount(): Promise<number> {
  const rows = await sql<{ n: number | string }>("select count(*)::int as n from managers");
  return Number(rows[0]?.n ?? 0);
}