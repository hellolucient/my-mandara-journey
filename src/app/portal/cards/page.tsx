import Link from "next/link";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { requireSpaManagerReady } from "@/lib/manager-auth";
import { listStoriesForManager } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function PortalCardsPage() {
  const manager = await requireSpaManagerReady();
  const stories = await listStoriesForManager(manager.id);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Your spa</p>
          <h1 className="font-display text-5xl text-[#1a3f36]">Journey cards</h1>
          <p className="mt-2 max-w-xl text-sm text-[#5e6b64]">
            {stories.length} card{stories.length === 1 ? "" : "s"} for {manager.propertyName}. Save drafts anytime; export when complete.
          </p>
        </div>
        <Link
          href="/portal/cards/new"
          className="inline-flex h-11 items-center rounded-full bg-[#1e4038] px-5 text-sm text-[#f6f1e6]"
        >
          New card
        </Link>
      </div>

      {stories.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#d3c4ae] bg-[#f7f3ea] px-6 py-10">
          <p className="text-sm text-[#5e6b64]">No cards yet. Start with a new card — you can save a draft and finish later.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {stories.map((story) => (
            <li key={story.id} className="overflow-hidden rounded-3xl border border-[#e4d8c8] bg-[#f7f3ea]">
              <div className="flex gap-4 p-4">
                {story.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={story.photos[0].src} alt="" className="size-20 rounded-2xl object-cover" />
                ) : (
                  <div className="font-display grid size-20 place-items-center rounded-2xl bg-[#e7efe6] text-2xl text-[#1e4038]">
                    {(story.name.trim() || "?").slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display truncate text-2xl text-[#1a3f36]">
                      {story.name.trim() || "Unnamed card"}
                    </span>
                    <ManagerCardStatusBadge story={story} />
                  </span>
                  <span className="mt-1 block truncate text-sm text-[#5e6b64]">{story.role}</span>
                  <span className="mt-3 flex gap-3 text-sm">
                    <Link href={`/portal/cards/${story.id}/card`} className="text-[#1e4038] underline-offset-4 hover:underline">
                      Open card
                    </Link>
                    <Link href={`/portal/cards/${story.id}`} className="text-[#1e4038] underline-offset-4 hover:underline">
                      Edit
                    </Link>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}