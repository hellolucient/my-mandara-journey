import { redirect } from "next/navigation";
import { RecoveryCodesPanel } from "@/components/manager-portal-forms";
import { requireSpaManager } from "@/lib/manager-auth";
import { readRecoveryCodesFlash } from "@/lib/portal-actions";

export const dynamic = "force-dynamic";

export default async function PortalRecoveryCodesPage() {
  await requireSpaManager();
  const codes = await readRecoveryCodesFlash();
  if (!codes?.length) redirect("/portal/cards");
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl text-[#1a3f36]">Recovery codes</h1>
      <div className="mt-8">
        <RecoveryCodesPanel codes={codes} />
      </div>
    </div>
  );
}