import { Suspense } from "react";
import VerifyFixesClient from "./verify-fixes-client";

export default function VerifyFixesPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm">Loading…</p>}>
      <VerifyFixesClient />
    </Suspense>
  );
}