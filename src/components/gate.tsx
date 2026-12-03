"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ownerLogin, setupOwnerPassword, type FormState } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function GateError({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return (
    <p className="rounded-xl bg-[#f6e4d8] px-3 py-2 text-sm text-[#6b3a28]" role="alert">
      {state.error}
    </p>
  );
}

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 w-full rounded-full bg-[#1e4038] text-[#f6f1e6] hover:bg-[#16332d]"
    >
      {pending ? "One moment…" : children}
    </Button>
  );
}

export function SetupOwnerForm() {
  const [state, action] = useActionState(setupOwnerPassword, null);
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="password">Choose a password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="h-11 bg-[#f7f3ea]"
        />
        <p className="text-xs text-[#6d6458]">Only Trent uses this site. At least 8 characters.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirm password</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="h-11 bg-[#f7f3ea]"
        />
      </div>
      <GateError state={state} />
      <Submit>Open the workspace</Submit>
    </form>
  );
}

export function OwnerLoginForm() {
  const [state, action] = useActionState(ownerLogin, null);
  return (
    <form action={action} className="space-y-4">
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
      <GateError state={state} />
      <Submit>Sign in</Submit>
    </form>
  );
}