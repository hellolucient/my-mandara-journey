import { managerCardIsComplete, isManagerPortalStory } from "@/lib/manager-story-validate";
import type { Story } from "@/lib/types";

export function ManagerCardStatusBadge({ story }: { story: Story }) {
  if (!isManagerPortalStory(story)) return null;
  const complete = managerCardIsComplete(story);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase ${
        complete
          ? "bg-[#dce8e2] text-[#1e4038]"
          : "border border-[#d3c4ae] bg-[#faf6ed] text-[#8a623c]"
      }`}
    >
      {complete ? "Complete" : "Draft"}
    </span>
  );
}