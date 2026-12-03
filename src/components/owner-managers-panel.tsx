"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  createSpaManager,
  ownerResetSpaManager,
  toggleSpaManagerDisabled,
  type ManagerAdminState,
} from "@/lib/actions";
import type { ManagerAccountRow } from "@/lib/manager-accounts";
import { RESORTS } from "@/lib/resorts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6]">
      {pending ? "Working…" : label}
    </Button>
  );
}

export function OwnerManagersPanel({
  accounts,
  emailResetConfigured,
  emailResetMissing,
}: {
  accounts: ManagerAccountRow[];
  emailResetConfigured: boolean;
  emailResetMissing: string[];
}) {
  const [createState, createAction] = useActionState(createSpaManager, null as ManagerAdminState);
  const [resetState, resetAction] = useActionState(ownerResetSpaManager, null as ManagerAdminState);
  const createError = createState && "error" in createState ? createState.error : undefined;
  const resetError = resetState && "error" in resetState ? resetState.error : undefined;

  return (
    <div className="space-y-10">
      <section className="rounded-3xl border border-[#e4d8c8] bg-[#f7f3ea] p-6">
        <h2 className="font-display text-3xl text-[#1a3f36]">Email reset (optional)</h2>
        <p className="mt-2 text-sm text-[#5e6b64]">
          {emailResetConfigured
            ? "Managers with an email on file can request a reset link from the forgot-password screen."
            : `Not configured. Add ${emailResetMissing.join(" and ")} on the host to enable email reset links. Recovery codes always work.`}
        </p>
      </section>

      <section className="rounded-3xl border border-[#e4d8c8] bg-[#f7f3ea] p-6">
        <h2 className="font-display text-3xl text-[#1a3f36]">Create manager</h2>
        <p className="mt-2 text-sm text-[#5e6b64]">
          Each manager only sees cards for their spa. Share the temporary password once; they must change it at first login.
        </p>
        <form action={createAction} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="username">Username</Label>
            <Input id="username" name="username" required className="h-11 bg-[#faf6ed]" placeholder="hakuraa.cards" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="displayName">Display name</Label>
            <Input id="displayName" name="displayName" className="h-11 bg-[#faf6ed]" placeholder="Spa manager" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="propertyName">Spa / resort</Label>
            <select
              id="propertyName"
              name="propertyName"
              required
              className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#faf6ed] px-3 text-sm"
            >
              <option value="">Choose a resort</option>
              {RESORTS.map((resort) => (
                <option key={resort.name} value={resort.name}>
                  {resort.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" name="email" type="email" className="h-11 bg-[#faf6ed]" placeholder="manager@resort.com" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="temporaryPassword">Temporary password</Label>
            <Input id="temporaryPassword" name="temporaryPassword" required minLength={8} className="h-11 bg-[#faf6ed]" />
          </div>
          <p className="text-sm text-[#6b3a28] sm:col-span-2">{createError ?? ""}</p>
          <Submit label="Create manager" />
        </form>
        {createState && "created" in createState && createState.created ? (
          <div className="mt-6 rounded-2xl border border-[#dce8e2] bg-[#f0f6f3] p-4 text-sm text-[#1e4038]">
            <p className="font-medium">Copy once — not shown again</p>
            <p className="mt-2">
              Username: <strong>{createState.created.username}</strong>
            </p>
            <p>
              Temporary password: <strong>{createState.created.temporaryPassword}</strong>
            </p>
            <p className="mt-2 text-[#5e6b64]">
              The manager will choose a new password at first login and receive one-time recovery codes.
            </p>
          </div>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-[#1a3f36]">Manager accounts</h2>
        {accounts.length === 0 ? (
          <p className="text-sm text-[#5e6b64]">No spa managers yet.</p>
        ) : (
          <ul className="space-y-3">
            {accounts.map((account) => (
              <li key={account.id} className="rounded-2xl border border-[#e4d8c8] bg-[#f7f3ea] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xl text-[#1a3f36]">{account.displayName}</p>
                    <p className="text-sm text-[#5e6b64]">
                      @{account.username} · {account.propertyName}
                    </p>
                    <p className="mt-1 text-xs text-[#7a6d5e]">
                      {account.disabled ? "Disabled" : "Active"} ·{" "}
                      {account.mustChangePassword ? "Must change password" : "Password set"} ·{" "}
                      {account.hasRecoveryCodes ? "Recovery codes on file" : "No recovery codes"}
                    </p>
                  </div>
                  <form action={toggleSpaManagerDisabled}>
                    <input type="hidden" name="id" value={account.id} />
                    <input type="hidden" name="disabled" value={account.disabled ? "0" : "1"} />
                    <Button type="submit" variant="outline" className="h-9 rounded-full border-[#d3c4ae]">
                      {account.disabled ? "Enable" : "Disable"}
                    </Button>
                  </form>
                </div>
                <form action={resetAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-[#e4d8c8] pt-4">
                  <input type="hidden" name="id" value={account.id} />
                  <input type="hidden" name="username" value={account.username} />
                  <div className="min-w-[12rem] flex-1 space-y-1">
                    <Label className="text-xs">Owner reset — new temporary password</Label>
                    <Input name="temporaryPassword" required minLength={8} className="h-10 bg-[#faf6ed]" />
                  </div>
                  <Submit label="Reset password" />
                </form>
              </li>
            ))}
          </ul>
        )}
        {resetState && "reset" in resetState && resetState.reset ? (
          <div className="rounded-2xl border border-[#dce8e2] bg-[#f0f6f3] p-4 text-sm">
            <p>
              Reset <strong>{resetState.reset.username}</strong> — temporary password:{" "}
              <strong>{resetState.reset.temporaryPassword}</strong>
            </p>
            <p className="mt-2">New recovery codes:</p>
            <ul className="mt-1 grid gap-1 font-mono text-xs sm:grid-cols-2">
              {resetState.reset.recoveryCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {resetError ? <p className="text-sm text-[#6b3a28]">{resetError}</p> : null}
      </section>
    </div>
  );
}