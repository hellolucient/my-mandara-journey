import { OwnerManagersPanel } from "@/components/owner-managers-panel";
import { listManagerAccounts } from "@/lib/manager-accounts";
import { emailResetConfig } from "@/lib/manager-email";

export const dynamic = "force-dynamic";

export default async function DeskManagersPage() {
  const [accounts, emailCfg] = await Promise.all([listManagerAccounts(), Promise.resolve(emailResetConfig())]);

  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Owner workspace</p>
      <h1 className="font-display text-5xl text-[#1a3f36]">Spa managers</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5e6b64]">
        Create or disable manager logins per resort. Each manager only sees cards for their spa. Reset passwords here as a last resort.
      </p>
      <div className="mt-10">
        <OwnerManagersPanel
          accounts={accounts}
          emailResetConfigured={emailCfg.configured}
          emailResetMissing={emailCfg.missing}
        />
      </div>
    </div>
  );
}