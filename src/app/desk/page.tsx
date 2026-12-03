import Link from "next/link";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { isManagerPortalStory } from "@/lib/manager-story-validate";
import { listStories } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function DeskPage() {
  const stories = await listStories();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Owner workspace</p>
          <h1 className="font-display text-5xl text-[#1a3f36]">Story cards</h1>
          <p className="mt-2 max-w-xl text-sm text-[#5e6b64]">
            {stories.length > 0
              ? `${stories.length} card${stories.length === 1 ? "" : "s"} ready to review, print, or export.`
              : "Import Word profiles or add a card manually."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/desk/import"
            className="inline-flex h-11 items-center rounded-full bg-[#1e4038] px-5 text-sm text-[#f6f1e6]"
          >
            Import profiles
          </Link>
          <Link
            href="/desk/new"
            className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
          >
            Add manually
          </Link>
          <Link
            href="/desk/manager/new"
            className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
          >
            Manager card (preview)
          </Link>
        </div>
      </div>

      {stories.length === 0 ? (
        <div className="mt-10 max-w-xl rounded-3xl border border-dashed border-[#d3c4ae] bg-[#f7f3ea] px-6 py-10">
          <h2 className="font-display text-3xl text-[#1a3f36]">No cards yet</h2>
          <p className="mt-2 leading-relaxed text-[#3d4f48]">
            Drop in .docx profile files from spa managers (use the Word template for a predictable layout), review each
            import, then print or export PDFs.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/desk/import"
              className="inline-flex h-11 items-center rounded-full bg-[#1e4038] px-5 text-sm text-[#f6f1e6]"
            >
              Import profiles
            </Link>
            <Link
              href="/desk/sample"
              className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
            >
              Look at the sample
            </Link>
          </div>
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
                    {story.name.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display truncate text-2xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h2>
                    <ManagerCardStatusBadge story={story} />
                  </div>
                  <p className="truncate text-sm text-[#5e6b64]">
                    {[story.role, story.propertyName, story.locationLabel].filter(Boolean).join(" · ")}
                  </p>
                  {story.importFlags.length > 0 ? (
                    <p className="mt-1 text-xs text-[#8a623c]">
                      {story.importFlags.length} item{story.importFlags.length === 1 ? "" : "s"} to check
                    </p>
                  ) : null}
                  {story.narrativeIsDraft ? (
                    <p className="mt-0.5 text-xs italic text-[#8a623c]">Story is a draft from timeline</p>
                  ) : null}
                  <div className="mt-3 flex gap-3 text-sm">
                    <Link
                      href={isManagerPortalStory(story) ? `/desk/manager/${story.id}/card` : `/desk/${story.id}/card`}
                      className="text-[#1e4038] underline-offset-4 hover:underline"
                    >
                      Open card
                    </Link>
                    <Link
                      href={isManagerPortalStory(story) ? `/desk/manager/${story.id}` : `/desk/${story.id}`}
                      className="text-[#1e4038] underline-offset-4 hover:underline"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}