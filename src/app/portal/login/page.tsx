import Link from "next/link";
import { redirect } from "next/navigation";
import { Mark } from "@/components/mark";
import { ManagerLoginForm } from "@/components/manager-portal-forms";
import { getCurrentSpaManager } from "@/lib/manager-auth";

export const dynamic = "force-dynamic";

export default async function PortalLoginPage() {
  const manager = await getCurrentSpaManager();
  if (manager) {
    if (manager.mustChangePassword) redirect("/portal/change-password");
    redirect("/portal/cards");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 flex items-center gap-3 text-[#1e4038]">
        <Mark className="size-10" />
        <div>
          <p className="font-display text-2xl text-[#1a3f36]">Manager sign in</p>
          <p className="text-sm text-[#6d6458]">Your spa&apos;s journey cards</p>
        </div>
      </div>
      <ManagerLoginForm />
      <p className="mt-8 text-center text-sm text-[#7a6d5e]">
        <Link href="/" className="text-[#1e4038] underline-offset-4 hover:underline">
          Owner workspace
        </Link>
      </p>
    </div>
  );
}