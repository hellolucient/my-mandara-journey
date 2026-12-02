import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const owner = await getCurrentOwner();
  if (!owner) redirect("/");
  return <DeskShell>{children}</DeskShell>;
}