import { ImportPanel } from "@/components/import-panel";

export const dynamic = "force-dynamic";

export default function ImportPage() {
  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Import</p>
      <h1 className="font-display mb-2 text-5xl text-[#1a3f36]">Profile files</h1>
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-[#5e6b64]">
        Spa managers send Word profiles — ideally using the template. Upload a batch here; each file becomes one card to
        review before printing.
      </p>
      <ImportPanel />
    </div>
  );
}