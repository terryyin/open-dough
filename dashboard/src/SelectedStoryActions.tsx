// The Dashboard action row's actions for the page's selected story, in one
// group: a Backlog story's Starts, Inspect story for a Backlog or Taken story,
// and Notes for any story the published work names, including a Recently done
// one. A selection no published entry names offers nothing. The row reads the
// selection and never sets it (ADR 0008).
import type { ReactNode } from "react";
import { useDoneStoryRead } from "./doneStoriesRead.ts";
import { useStorySelection } from "./pageStorySelection.tsx";
import { storyStartupReason } from "./protectedFrame.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { SelectedStoryInspect } from "./SelectedStoryInspect.tsx";
import { BacklogStoryStarts } from "./SelectedStoryStarts.tsx";
import { StoryNotes } from "./StoryNotesControl.tsx";
import type { StoryStartLaunches } from "./storyStartGate.ts";

// The row's group for the selected story's actions.
export function SelectedStoryGroup({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <div
      className="selected-story-actions"
      role="group"
      aria-label="Selected story actions"
    >
      {children}
    </div>
  );
}

// Which published entry the selection names, and its stage.
function selectedEntryOf(work: PublishedWork | undefined, identity?: string) {
  if (work === undefined || identity === undefined) return undefined;
  const backlog = work.backlog.find((each) => each.identity === identity);
  if (backlog !== undefined)
    return { stage: "backlog", entry: backlog } as const;
  const taken = work.taken.find((each) => each.identity === identity);
  if (taken !== undefined) return { stage: "taken", entry: taken } as const;
  const record =
    work.done?.status === "catalogued"
      ? work.done.records.find((each) => each.identity === identity)
      : undefined;
  return record === undefined
    ? undefined
    : ({ stage: "done", identity, record } as const);
}

export function SelectedStoryActions({
  sourceId,
  work,
  launches,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: StoryStartLaunches;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const selected = selectedEntryOf(work, selectedIdentity);
  // A Recently done story's title is its done record's, once the page has
  // read it, as its card shows it; the row reads no record itself.
  const done = useDoneStoryRead(
    sourceId,
    selected?.stage === "done" ? selected.record : undefined,
  );
  if (selected === undefined) return null;
  if (selected.stage === "done")
    return (
      <SelectedStoryGroup>
        <StoryNotes
          sourceId={sourceId}
          identity={selected.identity}
          title={done?.title ?? selected.identity}
          inDashboardActions
        />
      </SelectedStoryGroup>
    );
  const { entry } = selected;
  // While the story starts, its actions are unavailable, described by its
  // card's startup status.
  const unavailableReason = storyStartupReason(
    launches,
    sourceId,
    entry.identity,
  );
  return (
    <SelectedStoryGroup>
      {selected.stage === "backlog" && (
        <BacklogStoryStarts
          sourceId={sourceId}
          entry={entry}
          launches={launches}
        />
      )}
      <SelectedStoryInspect
        key={entry.identity}
        sourceId={sourceId}
        identity={entry.identity}
        unavailableReason={unavailableReason}
      />
      <StoryNotes
        sourceId={sourceId}
        identity={entry.identity}
        title={entry.title}
        inDashboardActions
        unavailableReason={unavailableReason}
      />
    </SelectedStoryGroup>
  );
}
