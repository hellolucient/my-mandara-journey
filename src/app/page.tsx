import { redirect } from "next/navigation";
import { Mark } from "@/components/mark";
import { CardFront } from "@/components/story-card";
import { SheetScaler } from "@/components/sheet-scaler";
import { OwnerLoginForm, SetupOwnerForm } from "@/components/gate";
import { getCurrentOwner, ownerPasswordConfigured } from "@/lib/auth";
import { sampleStory } from "@/lib/sample-story";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function HomePage() {
  const owner = await getCurrentOwner();
  if (owner) redirect("/desk");
  const configured = await ownerPasswordConfigured();

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:px-8">
      <section className="min-w-0">
        <div className="mb-6 flex items-center gap-3 text-[#1e4038]">
          <Mark className="size-11" />
          <p className="text-[11px] tracking-[0.22em] uppercase">Our Mandara journey</p>
        </div>
        <h1 className="font-display text-5xl leading-[0.95] text-[#1a3f36]">
          Every journey starts somewhere
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-[#3d4f48]">
          {configured
            ? "Sign in with the owner password. Import spa manager profiles, review each card, then print or export PDFs."
            : "Choose a password for this workspace — only you will use it. Then import Word profiles and build the wall cards."}
        </p>
        <div className="mt-8 max-w-md">{configured ? <OwnerLoginForm /> : <SetupOwnerForm />}</div>
        <p className="mt-6 max-w-md text-sm text-[#5e6b64]">
          Spa manager?{" "}
          <a href="/portal/login" className="text-[#1e4038] underline-offset-4 hover:underline">
            Sign in to the manager portal
          </a>
          .
        </p>
      </section>
      <section className="mx-auto w-full min-w-0">
        <p className="mb-2 text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Sample wall card</p>
        <SheetScaler>
          <CardFront story={sampleStory} sample />
        </SheetScaler>
      </section>
    </div>
  );
}