import { randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { OWNER_STORY_ID } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateRecoveryCodes, hashRecoveryCodes } from "@/lib/manager-recovery";
import {
  readManagerRecoveryHashes,
  setManagerRecoveryHashes,
  type SpaManager,
} from "@/lib/manager-auth";
import { resortByName } from "@/lib/resorts";

export type ManagerAccountRow = SpaManager & {
  createdAt: string;
  hasRecoveryCodes: boolean;
};

type ListRow = {
  id: string;
  username: string;
  display_name: string;
  property_name: string;
  email: string | null;
  disabled: boolean;
  must_change_password: boolean;
  recovery_codes_hashes: unknown;
  created_at: Date | string;
};

function toAccount(row: ListRow): ManagerAccountRow {
  const hashes = Array.isArray(row.recovery_codes_hashes) ? row.recovery_codes_hashes : [];
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    propertyName: row.property_name,
    email: row.email?.trim() ?? "",
    disabled: Boolean(row.disabled),
    mustChangePassword: Boolean(row.must_change_password),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    hasRecoveryCodes: hashes.length > 0,
  };
}

export async function listManagerAccounts(): Promise<ManagerAccountRow[]> {
  const rows = await sql<ListRow>(
    `select id, username, display_name, property_name, email, disabled, must_change_password, recovery_codes_hashes, created_at
     from managers where id <> $1 order by property_name, username`,
    [OWNER_STORY_ID],
  );
  return rows.map(toAccount);
}

export async function createManagerAccount(input: {
  username: string;
  displayName: string;
  propertyName: string;
  email?: string;
  temporaryPassword: string;
}): Promise<{ id: string; username: string; temporaryPassword: string }> {
  const resort = resortByName(input.propertyName);
  if (!resort) throw new Error("Choose a resort from the list.");
  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,40}$/.test(username)) {
    throw new Error("Username must be 3–41 characters: letters, numbers, dot, dash, underscore.");
  }
  if (input.temporaryPassword.length < 8) throw new Error("Temporary password must be at least 8 characters.");

  const exists = await sql<{ id: string }>(`select id from managers where lower(username) = lower($1)`, [username]);
  if (exists[0]) throw new Error("That username is already in use.");

  const id = randomBytes(16).toString("hex");

  await sql(
    `insert into managers (id, username, password_hash, display_name, property_name, email, disabled, must_change_password, recovery_codes_hashes)
     values ($1, $2, $3, $4, $5, $6, false, true, '[]'::jsonb)`,
    [
      id,
      username,
      await hashPassword(input.temporaryPassword),
      input.displayName.trim().slice(0, 80) || username,
      input.propertyName,
      input.email?.trim().slice(0, 120) ?? null,
    ],
  );

  return { id, username, temporaryPassword: input.temporaryPassword };
}

export async function setManagerDisabled(managerId: string, disabled: boolean): Promise<void> {
  await sql(`update managers set disabled = $2, updated_at = now() where id = $1 and id <> $3`, [
    managerId,
    disabled,
    OWNER_STORY_ID,
  ]);
}

export async function ownerResetManagerPassword(
  managerId: string,
  temporaryPassword: string,
): Promise<string[]> {
  if (temporaryPassword.length < 8) throw new Error("Temporary password must be at least 8 characters.");
  const codes = generateRecoveryCodes(10);
  const hashes = await hashRecoveryCodes(codes);
  await sql(
    `update managers
     set password_hash = $2, must_change_password = true, recovery_codes_hashes = $3::jsonb, updated_at = now()
     where id = $1 and id <> $4`,
    [managerId, await hashPassword(temporaryPassword), JSON.stringify(hashes), OWNER_STORY_ID],
  );
  return codes;
}

export async function issueFreshRecoveryCodes(managerId: string): Promise<string[]> {
  const codes = generateRecoveryCodes(10);
  await setManagerRecoveryHashes(managerId, await hashRecoveryCodes(codes));
  return codes;
}

export async function verifyManagerRecoveryAndSetPassword(
  username: string,
  recoveryCode: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{ id: string; recovery_codes_hashes: unknown }>(
    `select id, recovery_codes_hashes from managers where lower(username) = lower($1) and id <> $2 and disabled = false`,
    [username.trim(), OWNER_STORY_ID],
  );
  const row = rows[0];
  if (!row) return { ok: false, error: "No account found for that username." };
  if (newPassword.length < 8) return { ok: false, error: "Use at least 8 characters." };

  const stored = await readManagerRecoveryHashes(row.id);
  if (stored.length === 0) return { ok: false, error: "No recovery codes on file. Ask the owner to reset your account." };

  const { recoveryCodeMatches, consumeRecoveryCode } = await import("@/lib/manager-recovery");
  if (!(await recoveryCodeMatches(stored, recoveryCode))) {
    return { ok: false, error: "That recovery code is not correct." };
  }
  const remaining = await consumeRecoveryCode(stored, recoveryCode);
  await setManagerRecoveryHashes(row.id, remaining);
  await sql(
    `update managers set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`,
    [row.id, await hashPassword(newPassword)],
  );
  return { ok: true };
}