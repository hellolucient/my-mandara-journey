import { createHash, randomBytes } from "node:crypto";
import { verifyPassword, hashPassword } from "@/lib/auth";

/** Format: XXXX-XXXX (no ambiguous chars). */
export function generateRecoveryCodes(count = 10): string[] {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    let part = "";
    for (let j = 0; j < 8; j++) {
      part += alphabet[randomBytes(1)[0]! % alphabet.length];
    }
    codes.push(`${part.slice(0, 4)}-${part.slice(4)}`);
  }
  return codes;
}

function normalizeRecoveryCode(code: string): string {
  return code.replace(/\s+/g, "").toUpperCase();
}

export async function hashRecoveryCodes(codes: string[]): Promise<string[]> {
  const hashes: string[] = [];
  for (const code of codes) {
    const normalized = normalizeRecoveryCode(code);
    hashes.push(await hashPassword(`recovery:${normalized}`));
  }
  return hashes;
}

export async function recoveryCodeMatches(storedHashes: string[], code: string): Promise<boolean> {
  const normalized = normalizeRecoveryCode(code);
  for (const hash of storedHashes) {
    if (await verifyPassword(`recovery:${normalized}`, hash)) return true;
  }
  return false;
}

export async function consumeRecoveryCode(storedHashes: string[], code: string): Promise<string[]> {
  const normalized = normalizeRecoveryCode(code);
  const next: string[] = [];
  let consumed = false;
  for (const hash of storedHashes) {
    if (!consumed && (await verifyPassword(`recovery:${normalized}`, hash))) {
      consumed = true;
      continue;
    }
    next.push(hash);
  }
  return consumed ? next : storedHashes;
}

export function hashEmailToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}