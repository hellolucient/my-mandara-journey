"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  dismissRecoveryCodesFlash,
  forgotPasswordRequest,
  forgotPasswordWithCode,
  managerChangePassword,
  managerLogin,
  resetPasswordWithEmailToken,
} from "@/lib/portal-actions";
import type { FormState } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 w-full rounded-full bg-[#1e4038] text-[#f6f1e6]">
      {pending ? "Please wait…" : label}
    </Button>
  );
}

export function ManagerLoginForm() {
  const [state, action] = useActionState(managerLogin, null as FormState);
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="username">Username</Label>
        <Input id="username" name="username" required autoComplete="username" className="h-11 bg-[#f7f3ea]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="h-11 bg-[#f7f3ea]"
        />
      </div>
      {state?.error ? <p className="text-sm text-[#6b3a28]">{state.error}</p> : null}
      <Submit label="Sign in" />
      <p className="text-center text-sm">
        <Link href="/portal/forgot-password" className="text-[#1e4038] underline-offset-4 hover:underline">
          Forgot password
        </Link>
      </p>
    </form>
  );
}

export function ManagerChangePasswordForm({ forced }: { forced?: boolean }) {
  const [state, action] = useActionState(managerChangePassword, null as FormState);
  return (
    <form action={action} className="max-w-md space-y-4">
      {forced ? (
        <p className="rounded-2xl border border-[#e0b896] bg-[#fff8f0] px-4 py-3 text-sm text-[#6b3a28]">
          Choose a new password before you continue. You will receive one-time recovery codes next.
        </p>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="currentPassword">Current password</Label>
        <Input id="currentPassword" name="currentPassword" type="password" required className="h-11 bg-[#f7f3ea]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="newPassword">New password</Label>
        <Input id="newPassword" name="newPassword" type="password" required minLength={8} className="h-11 bg-[#f7f3ea]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input id="confirmPassword" name="confirmPassword" type="password" required className="h-11 bg-[#f7f3ea]" />
      </div>
      {state?.error ? <p className="text-sm text-[#6b3a28]">{state.error}</p> : null}
      <Submit label="Save password" />
    </form>
  );
}

export function ForgotPasswordUsernameForm({
  emailConfigured,
  emailMissing,
}: {
  emailConfigured: boolean;
  emailMissing: string[];
}) {
  const [state, action] = useActionState(forgotPasswordRequest, null as FormState);
  return (
    <div className="max-w-md space-y-6">
      <form action={action} className="space-y-4">
        <input type="hidden" name="method" value="recovery" />
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <Input id="username" name="username" required className="h-11 bg-[#f7f3ea]" />
        </div>
        {state?.error ? <p className="text-sm text-[#6b3a28]">{state.error}</p> : null}
        {state?.saved ? (
          <p className="text-sm text-[#1e4038]">If that account has email on file, a reset link was sent.</p>
        ) : null}
        <Submit label="Continue with recovery code" />
      </form>
      {emailConfigured ? (
        <form action={action} className="space-y-4 border-t border-[#e4d8c8] pt-6">
          <input type="hidden" name="method" value="email" />
          <p className="text-sm text-[#5e6b64]">Or receive an email link (when an address is on file).</p>
          <div>
            <Label htmlFor="username-email">Username</Label>
            <Input id="username-email" name="username" required className="mt-1.5 h-11 bg-[#f7f3ea]" />
          </div>
          <Submit label="Email me a reset link" />
        </form>
      ) : (
        <p className="text-sm text-[#7a6d5e]">
          Email reset is not configured ({emailMissing.join(", ")}). Use a recovery code or ask the owner to reset your account.
        </p>
      )}
    </div>
  );
}

export function ForgotPasswordCodeForm({ username }: { username: string }) {
  const [state, action] = useActionState(forgotPasswordWithCode, null as FormState);
  return (
    <form action={action} className="max-w-md space-y-4">
      <input type="hidden" name="username" value={username} />
      <div className="space-y-1.5">
        <Label htmlFor="recoveryCode">Recovery code</Label>
        <Input id="recoveryCode" name="recoveryCode" required className="h-11 bg-[#f7f3ea] font-mono" placeholder="XXXX-XXXX" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="newPassword">New password</Label>
        <Input id="newPassword" name="newPassword" type="password" required minLength={8} className="h-11 bg-[#f7f3ea]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input id="confirmPassword" name="confirmPassword" type="password" required className="h-11 bg-[#f7f3ea]" />
      </div>
      {state?.error ? <p className="text-sm text-[#6b3a28]">{state.error}</p> : null}
      <Submit label="Set new password" />
    </form>
  );
}

export function EmailResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordWithEmailToken, null as FormState);
  return (
    <form action={action} className="max-w-md space-y-4">
      <input type="hidden" name="token" value={token} />
      <div className="space-y-1.5">
        <Label htmlFor="newPassword">New password</Label>
        <Input id="newPassword" name="newPassword" type="password" required minLength={8} className="h-11 bg-[#f7f3ea]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input id="confirmPassword" name="confirmPassword" type="password" required className="h-11 bg-[#f7f3ea]" />
      </div>
      {state?.error ? <p className="text-sm text-[#6b3a28]">{state.error}</p> : null}
      <Submit label="Save password" />
    </form>
  );
}

export function RecoveryCodesPanel({ codes }: { codes: string[] }) {
  return (
    <div className="max-w-lg space-y-4">
      <p className="text-sm text-[#5e6b64]">
        Save these recovery codes somewhere safe. Each code works once if you forget your password. They will not be shown again.
      </p>
      <ul className="grid gap-2 rounded-2xl border border-[#dce8e2] bg-[#f0f6f3] p-4 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <form action={dismissRecoveryCodesFlash}>
        <Button type="submit" className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6]">
          I have saved these codes
        </Button>
      </form>
    </div>
  );
}