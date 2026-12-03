import Link from "next/link";
import { logout } from "@/lib/actions";
import { Mark } from "@/components/mark";

export function DeskShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="no-print border-b border-[#e4d8c8]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/desk" className="flex items-center gap-2 text-[#1e4038]">
            <Mark className="size-9" />
            <span>
              <span className="font-display block text-xl leading-none">Mandara cards</span>
              <span className="text-xs text-[#6d6458]">Owner workspace</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            <Link href="/desk" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              All cards
            </Link>
            <Link href="/desk/managers" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              Managers
            </Link>
            <Link href="/desk/import" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              Import
            </Link>
            <Link href="/desk/export" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              Export
            </Link>
            <Link href="/desk/new" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              Add manually
            </Link>
            <Link href="/desk/sample" className="rounded-full px-3 py-2 hover:bg-[#e7efe6]">
              Sample card
            </Link>
            <a
              href="/templates/mandara-profile-template.docx"
              download
              className="rounded-full px-3 py-2 hover:bg-[#e7efe6]"
            >
              Word template
            </a>
            <form action={logout}>
              <button type="submit" className="rounded-full px-3 py-2 text-[#6d6458] hover:bg-[#e7efe6]">
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto min-w-0 max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}