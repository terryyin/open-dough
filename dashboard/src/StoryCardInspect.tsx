// The selected Story card's Inspect: a Detail disclosure, shaped like the
// card's Done history (`./StoryCardDoneSessions.tsx`), that opens or closes
// the card's inline detail (`./pageStoryInspection.tsx`). Opening brings the
// card into view, so the detail is, until the keyboard enters that detail;
// the keyboard stays on this control. Inspection leaves the selection as it
// is. The card's startup frame (`./StartupFrame.tsx`) protects it and
// describes it.
import { ChevronRight } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { Icon } from "./Icon.tsx";
import { bringStoryIntoView } from "./pageEntries.ts";
import { useFrameDescription } from "./protectedFrame.ts";
import { useStoryInspection } from "./pageStoryInspection.tsx";
import { storyReasonIds } from "./storyReasons.ts";

// Mounted per identity, so a reveal belongs to the story it opened.
export function StoryCardInspect({
  sourceId,
  identity,
}: {
  readonly sourceId: string;
  readonly identity: string;
}) {
  const { inspected, toggle } = useStoryInspection(sourceId);
  const open = inspected.includes(identity);
  const [revealed, reveal] = useState(0);
  const described = useFrameDescription();
  useLayoutEffect(() => {
    if (revealed === 0) return;
    const stop = bringStoryIntoView(identity);
    // The keyboard reaching the opened detail chooses the reading place there,
    // so arriving facts no longer bring the card's start back into view.
    const detail = storyReasonIds(identity).detail;
    const reading = (event: FocusEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(`[id="${detail}"]`) !== null
      )
        stop?.();
    };
    window.addEventListener("focusin", reading, true);
    return () => {
      window.removeEventListener("focusin", reading, true);
      stop?.();
    };
  }, [revealed, identity]);
  return (
    <button
      type="button"
      className="story-card-inspect frame-disclosure-button"
      aria-expanded={open}
      aria-controls={storyReasonIds(identity).detail}
      aria-describedby={described}
      onClick={() => {
        toggle(identity);
        if (!open) reveal((count) => count + 1);
      }}
    >
      <Icon icon={ChevronRight} />
      Detail
    </button>
  );
}
