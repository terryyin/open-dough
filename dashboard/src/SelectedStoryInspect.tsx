// The Dashboard action row's Inspect story for the selected story: it opens
// or closes the story card's inline detail (`./pageStoryInspection.tsx`) and
// is named Hide detail while the detail is open. Opening brings the card into
// view, so the detail is, until the keyboard enters that detail; the keyboard
// stays on this control. Inspection leaves the selection as it is.
import { List } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { DashboardActionButton } from "./Icon.tsx";
import { bringStoryIntoView } from "./pageEntries.ts";
import { useStoryInspection } from "./pageStoryInspection.tsx";
import { storyCardIds } from "./storyCardIds.ts";

// Mounted per identity, so a reveal belongs to the story it opened.
export function SelectedStoryInspect({
  sourceId,
  identity,
  unavailableReason,
}: {
  readonly sourceId: string;
  readonly identity: string;
  // The id of what says why the story's actions are unavailable, while they
  // are.
  readonly unavailableReason: string | undefined;
}) {
  const { inspected, toggle } = useStoryInspection(sourceId);
  const open = inspected.includes(identity);
  const [revealed, reveal] = useState(0);
  useLayoutEffect(() => {
    if (revealed === 0) return;
    const stop = bringStoryIntoView(identity);
    // The keyboard reaching the opened detail chooses the reading place there,
    // so arriving facts no longer bring the card's start back into view.
    const detail = storyCardIds(identity).detail;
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
  const name = open ? "Hide detail" : "Inspect story";
  return (
    <DashboardActionButton
      name={name}
      label={name}
      icon={List}
      aria-expanded={open}
      aria-controls={storyCardIds(identity).detail}
      aria-describedby={unavailableReason}
      disabled={unavailableReason !== undefined}
      onClick={() => {
        toggle(identity);
        if (!open) reveal((count) => count + 1);
      }}
    />
  );
}
