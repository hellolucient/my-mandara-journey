import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { OWNER_STORY_ID } from "@/lib/auth";

export const MANAGER_COOKIE = "mandara_manager_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export type SpaManager = {
  id: string;
  username: string;
  displayName: string;
  propertyName: string;
  email: string;
  disabled: boolean;
  mustChangePassword: boolean;
};

type ManagerRow = {
  id: string;
  username: string;
  display_name: string;
  property_name: string;
  password_hash: string;
  email: string | null;
  disabled: boolean;
  must_change_password: boolean;
  recovery_codes_hashes: unknown;
};

function toSpaManager(row: ManagerRow): SpaManager {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    propertyName: row.property_name,
    email: row.email?.trim() ?? "",
    disabled: Boolean(row.disabled),
    mustChangePassword: Boolean(row.must_change_password),
  };
}

export async function getManagerByUsername(username: string): Promise<(SpaManager & { passwordHash: string }) | null> {
  const rows = await sql<ManagerRow>(
    `select id, username, display_name, property_name, password_hash, email, disabled, must_change_password, recovery_codes_hashes
     from managers where lower(username) = lower($1) and id <> $2`,
    [username.trim(), OWNER_STORY_ID],
  );
  const row = rows[0];
  if (!row) return null;
  return { ...toSpaManager(row), passwordHash: row.password_hash };
}

export async function getManagerById(id: string): Promise<SpaManager | null> {
  const rows = await sql<ManagerRow>(
    `select id, username, display_name, property_name, password_hash, email, disabled, must_change_password, recovery_codes_hashes
     from managers where id = $1 and id <> $2`,
    [id, OWNER_STORY_ID],
  );
  return rows[0] ? toSpaManager(rows[0]) : null;
}

export async function verifyManagerPassword(username: string, password: string): Promise<SpaManager | null> {
  const account = await getManagerByUsername(username);
  if (!account || account.disabled) return null;
  const ok = await verifyPassword(password, account.passwordHash);
  if (!ok) return null;
  const { passwordHash, ...manager } = account;
  void passwordHash;
  return manager;
}

export async function openManagerSession(managerId: string): Promise<void> {
  const id = randomBytes(32).toString("hex");
  await sql(`insert into sessions (id, manager_id, expires_at) values ($1, $2, now() + interval '30 days')`, [
    id,
    managerId,
  ]);
  const jar = await cookies();
  jar.set(MANAGER_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export async function clearManagerSession(): Promise<void> {
  const jar = await cookies();
  const sessionId = jar.get(MANAGER_COOKIE)?.value;
  if (sessionId) {
    await sql("delete from sessions where id = $1", [sessionId]);
  }
  jar.delete({ name: MANAGER_COOKIE, path: "/" });
}

export async function getCurrentSpaManager(): Promise<SpaManager | null> {
  const jar = await cookies();
  const sessionId = jar.get(MANAGER_COOKIE)?.value;
  if (!sessionId) return null;
  const rows = await sql<ManagerRow>(
    `select m.id, m.username, m.display_name, m.property_name, m.password_hash, m.email, m.disabled, m.must_change_password, m.recovery_codes_hashes
     from sessions s
     join managers m on m.id = s.manager_id
     where s.id = $1 and s.expires_at > now() and m.id <> $2`,
    [sessionId, OWNER_STORY_ID],
  );
  const row = rows[0];
  if (!row || row.disabled) return null;
  return toSpaManager(row);
}

export async function requireSpaManager(): Promise<SpaManager> {
  const manager = await getCurrentSpaManager();
  if (!manager) redirect("/portal/login");
  return manager;
}

export async function requireSpaManagerReady(): Promise<SpaManager> {
  const manager = await requireSpaManager();
  if (manager.mustChangePassword) redirect("/portal/change-password");
  return manager;
}

export async function updateManagerPassword(managerId: string, newPassword: string): Promise<void> {
  if (newPassword.length < 8) throw new Error("Use at least 8 characters.");
  await sql(
    `update managers set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`,
    [managerId, await hashPassword(newPassword)],
  );
}

export async function setManagerRecoveryHashes(managerId: string, hashes: string[]): Promise<void> {
  await sql(`update managers set recovery_codes_hashes = $2::jsonb, updated_at = now() where id = $1`, [
    managerId,
    JSON.stringify(hashes.slice(0, 12)),
  ]);
}

export async function readManagerRecoveryHashes(managerId: string): Promise<string[]> {
  const rows = await sql<{ recovery_codes_hashes: unknown }>(
    `select recovery_codes_hashes from managers where id = $1`,
    [managerId],
  );
  const raw = rows[0]?.recovery_codes_hashes;
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string");
}