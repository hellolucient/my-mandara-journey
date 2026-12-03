import { PortalShell } from "@/components/portal-shell";
import { requireSpaManagerReady } from "@/lib/manager-auth";

export const dynamic = "force-dynamic";

export default async function PortalAccountLayout({ children }: { children: React.ReactNode }) {
  const manager = await requireSpaManagerReady();
  return <PortalShell propertyName={manager.propertyName}>{children}</PortalShell>;
}