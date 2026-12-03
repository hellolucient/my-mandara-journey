"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { importProfiles, type ImportResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6] hover:bg-[#16332d]"
    >
      {pending ? "Importing…" : "Import"}
    </Button>
  );
}

export function ImportPanel() {
  const [state, action] = useActionState(importProfiles, null as ImportResult | null);

  return (
    <div className="max-w-2xl space-y-8">
      <form action={action} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="docx">Profile files (.docx)</Label>
          <input
            id="docx"
            name="docx"
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            required
            className="block w-full text-sm text-[#3d4f48] file:mr-4 file:rounded-full file:border-0 file:bg-[#e7efe6] file:px-4 file:py-2 file:text-sm file:text-[#1e4038]"
          />
          <p className="text-sm text-[#5e6b64]">
            Upload one or many Word profiles. Missing fields stay blank and are flagged on the edit screen. Nothing is
            invented except an optional story draft from the timeline, clearly marked.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="images">Optional loose photographs</Label>
          <input
            id="images"
            name="images"
            type="file"
            accept="image/*"
            multiple
            className="block w-full text-sm text-[#3d4f48] file:mr-4 file:rounded-full file:border-0 file:bg-[#e7efe6] file:px-4 file:py-2 file:text-sm file:text-[#1e4038]"
          />
          <p className="text-xs text-[#6d6458]">
            Used only when a document has no embedded images (first batch of the same upload).
          </p>
        </div>
        <Submit />
        {state?.error ? (
          <p className="rounded-xl bg-[#f6e4d8] px-3 py-2 text-sm text-[#6b3a28]" role="alert">
            {state.error}
          </p>
        ) : null}
      </form>

      {state?.imported && state.imported.length > 0 ? (
        <div className="rounded-3xl border border-[#e4d8c8] bg-[#f7f3ea] p-6">
          <h2 className="font-display text-2xl text-[#1a3f36]">Imported {state.imported.length} cards</h2>
          <ul className="mt-4 space-y-3">
            {state.imported.map((item) => (
              <li key={item.id} className="rounded-2xl border border-[#e4d8c8] bg-white/60 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-[#1e4038]">{item.name}</p>
                  <Link href={`/desk/${item.id}`} className="text-sm text-[#1e4038] underline-offset-4 hover:underline">
                    Review
                  </Link>
                </div>
                {item.flags.length > 0 ? (
                  <ul className="mt-2 list-inside list-disc text-xs text-[#8a623c]">
                    {item.flags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-[#5e6b64]">All main fields found.</p>
                )}
              </li>
            ))}
          </ul>
          <Link href="/desk" className="mt-4 inline-block text-sm text-[#1e4038] underline-offset-4 hover:underline">
            Back to all cards
          </Link>
        </div>
      ) : null}

      <a
        href="/templates/mandara-profile-template.docx"
        download
        className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
      >
        Download Word template for spa managers
      </a>
    </div>
  );
}