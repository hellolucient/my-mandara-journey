import Link from "next/link";
import { EmailResetPasswordForm } from "@/components/manager-portal-forms";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 text-sm text-[#6b3a28]">
        This reset link is missing a token. Request a new one from{" "}
        <Link href="/portal/forgot-password" className="underline">
          forgot password
        </Link>
        .
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl text-[#1a3f36]">Choose a new password</h1>
      <div className="mt-8">
        <EmailResetPasswordForm token={token} />
      </div>
    </div>
  );
}