import Link from "next/link";
import { ForgotPasswordCodeForm, ForgotPasswordUsernameForm } from "@/components/manager-portal-forms";
import { emailResetConfig } from "@/lib/manager-email";

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ username?: string; step?: string }>;
}) {
  const params = await searchParams;
  const cfg = emailResetConfig();
  const username = params.username?.trim() ?? "";
  const stepCode = params.step === "code" && username;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl text-[#1a3f36]">Forgot password</h1>
      <p className="mt-2 text-sm text-[#5e6b64]">
        Use a one-time recovery code, or an email link when email reset is configured. The owner can reset your account as a last resort.
      </p>
      <div className="mt-8">
        {stepCode ? (
          <ForgotPasswordCodeForm username={username} />
        ) : (
          <ForgotPasswordUsernameForm emailConfigured={cfg.configured} emailMissing={cfg.missing} />
        )}
      </div>
      <p className="mt-8 text-sm">
        <Link href="/portal/login" className="text-[#1e4038] underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}