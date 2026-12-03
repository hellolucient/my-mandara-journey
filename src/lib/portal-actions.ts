"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { emailResetConfig, sendPasswordResetEmail } from "@/lib/manager-email";
import {
  clearManagerSession,
  getCurrentSpaManager,
  openManagerSession,
  readManagerRecoveryHashes,
  requireSpaManager,
  setManagerRecoveryHashes,
  updateManagerPassword,
  verifyManagerPassword,
} from "@/lib/manager-auth";
import { generateRecoveryCodes, hashEmailToken, hashRecoveryCodes, recoveryCodeMatches } from "@/lib/manager-recovery";
import { verifyManagerRecoveryAndSetPassword } from "@/lib/manager-accounts";
import { insertStory, parseManagerStoryForm, updateStory } from "@/lib/stories";
import { resortByName } from "@/lib/resorts";
import type { FormState } from "@/lib/actions";

const RECOVERY_FLASH = "mandara_recovery_codes";

export type PortalFormState = FormState & { codes?: string[] };

export async function managerLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const manager = await verifyManagerPassword(username, password);
  if (!manager) return { error: "That username or password is not correct." };
  await openManagerSession(manager.id);
  if (manager.mustChangePassword) redirect("/portal/change-password");
  redirect("/portal/cards");
}

export async function managerLogout(): Promise<void> {
  await clearManagerSession();
  redirect("/portal/login");
}

export async function managerChangePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const manager = await requireSpaManager();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (next.length < 8) return { error: "Use at least 8 characters." };
  if (next !== confirm) return { error: "New passwords do not match." };

  const account = await verifyManagerPassword(manager.username, current);
  if (!account) return { error: "Current password is not correct." };

  await updateManagerPassword(manager.id, next);

  let codes: string[] = [];
  const stored = await readManagerRecoveryHashes(manager.id);
  if (stored.length === 0) {
    codes = generateRecoveryCodes(10);
    await setManagerRecoveryHashes(manager.id, await hashRecoveryCodes(codes));
  }

  if (codes.length > 0) {
    const jar = await cookies();
    jar.set(RECOVERY_FLASH, JSON.stringify(codes), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
    redirect("/portal/recovery-codes");
  }

  revalidatePath("/portal/cards");
  redirect("/portal/cards");
}

export async function readRecoveryCodesFlash(): Promise<string[] | null> {
  const jar = await cookies();
  const raw = jar.get(RECOVERY_FLASH)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return null;
  }
}

export async function dismissRecoveryCodesFlash(): Promise<void> {
  const jar = await cookies();
  jar.delete({ name: RECOVERY_FLASH, path: "/" });
  redirect("/portal/cards");
}

export async function savePortalManagerStory(_prev: FormState, formData: FormData): Promise<FormState> {
  const manager = await requireSpaManager();
  if (manager.mustChangePassword) redirect("/portal/change-password");

  const parsed = parseManagerStoryForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const resort = resortByName(manager.propertyName);
  parsed.input.propertyName = manager.propertyName;
  if (resort) {
    parsed.input.locationLabel = resort.location;
    parsed.input.placeId = resort.placeId;
  }

  const opts = { managerSubmitted: parsed.managerSubmitted };
  const existingId = String(formData.get("id") ?? "");

  if (existingId) {
    const saved = await updateStory(existingId, manager.id, parsed.input, opts);
    if (!saved) return { error: "That card is no longer in your list." };
    revalidatePath("/portal/cards");
    revalidatePath(`/portal/cards/${existingId}`);
    redirect(`/portal/cards/${existingId}`);
  }

  const id = await insertStory(manager.id, parsed.input, opts);
  revalidatePath("/portal/cards");
  redirect(`/portal/cards/${id}`);
}

export async function forgotPasswordRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim();
  if (!username) return { error: "Enter your username." };

  const cfg = emailResetConfig();
  const rows = await sql<{ id: string; email: string | null }>(
    `select id, email from managers where lower(username) = lower($1) and disabled = false`,
    [username],
  );
  const row = rows[0];
  if (!row) {
    return { error: "If that account exists, you can use a recovery code on the next step." };
  }

  const method = String(formData.get("method") ?? "recovery");
  if (method === "email") {
    if (!cfg.configured) {
      return {
        error: `Email reset is not set up on this host. Add ${cfg.missing.join(" and ")}. Use a recovery code instead.`,
      };
    }
    if (!row.email?.trim()) {
      return { error: "No email is on file for this account. Use a recovery code, or ask the owner to add an email." };
    }
    const token = randomBytes(24).toString("hex");
    const tokenHash = hashEmailToken(token);
    const id = randomBytes(16).toString("hex");
    await sql(
      `insert into password_reset_tokens (id, manager_id, token_hash, kind, expires_at) values ($1, $2, $3, 'email', now() + interval '1 hour')`,
      [id, row.id, tokenHash],
    );
    const base = process.env.MANDARA_PUBLIC_URL?.trim() || process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000";
    const resetUrl = `${base.replace(/\/$/, "")}/portal/reset-password?token=${token}`;
    const sent = await sendPasswordResetEmail({ to: row.email, username, resetUrl });
    if (!sent.ok) return { error: sent.error };
    return { saved: true };
  }

  redirect(`/portal/forgot-password?username=${encodeURIComponent(username)}&step=code`);
}

export async function forgotPasswordWithCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "");
  const code = String(formData.get("recoveryCode") ?? "");
  const password = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (password !== confirm) return { error: "Passwords do not match." };
  const result = await verifyManagerRecoveryAndSetPassword(username, code, password);
  if (!result.ok) return { error: result.error };
  redirect("/portal/login");
}

export async function resetPasswordWithEmailToken(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const tokenHash = hashEmailToken(token);
  const rows = await sql<{ manager_id: string }>(
    `select manager_id from password_reset_tokens
     where token_hash = $1 and kind = 'email' and used_at is null and expires_at > now()`,
    [tokenHash],
  );
  const row = rows[0];
  if (!row) return { error: "This reset link is invalid or has expired." };

  const { hashPassword } = await import("@/lib/auth");
  await sql(`update managers set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`, [
    row.manager_id,
    await hashPassword(password),
  ]);
  await sql(`update password_reset_tokens set used_at = now() where token_hash = $1`, [tokenHash]);
  redirect("/portal/login");
}

/** Owner utility: confirm recovery codes exist for username (forgot flow hint). */
export async function managerHasRecoveryCodes(username: string): Promise<boolean> {
  const rows = await sql<{ n: number }>(
    `select coalesce(jsonb_array_length(recovery_codes_hashes), 0)::int as n
     from managers where lower(username) = lower($1)`,
    [username],
  );
  return Number(rows[0]?.n ?? 0) > 0;
}

export async function checkRecoveryCodeForForgot(username: string, code: string): Promise<boolean> {
  const rows = await sql<{ recovery_codes_hashes: unknown }>(
    `select recovery_codes_hashes from managers where lower(username) = lower($1) and disabled = false`,
    [username],
  );
  const raw = rows[0]?.recovery_codes_hashes;
  if (!Array.isArray(raw)) return false;
  const hashes = raw.filter((v): v is string => typeof v === "string");
  return await recoveryCodeMatches(hashes, code);
}

export async function getCurrentPortalManager() {
  return getCurrentSpaManager();
}