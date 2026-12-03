import { ManagerChangePasswordForm } from "@/components/manager-portal-forms";
import { requireSpaManager } from "@/lib/manager-auth";

export const dynamic = "force-dynamic";

export default async function PortalChangePasswordPage() {
  const manager = await requireSpaManager();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl text-[#1a3f36]">Change password</h1>
      <p className="mt-2 text-sm text-[#5e6b64]">
        Signed in as <strong>{manager.username}</strong> ({manager.propertyName}).
      </p>
      <div className="mt-8">
        <ManagerChangePasswordForm forced={manager.mustChangePassword} />
      </div>
    </div>
  );
}