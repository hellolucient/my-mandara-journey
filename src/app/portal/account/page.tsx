import { ManagerChangePasswordForm } from "@/components/manager-portal-forms";
import { requireSpaManagerReady } from "@/lib/manager-auth";

export const dynamic = "force-dynamic";

export default async function PortalAccountPage() {
  const manager = await requireSpaManagerReady();
  return (
    <div>
      <h1 className="font-display text-5xl text-[#1a3f36]">Password</h1>
      <p className="mt-2 text-sm text-[#5e6b64]">
        Signed in as <strong>{manager.username}</strong>. Use recovery codes on the forgot-password screen if you get locked out.
      </p>
      <div className="mt-8">
        <ManagerChangePasswordForm />
      </div>
    </div>
  );
}