// The selected Taken story's Start execution in the Dashboard actions
// (`./SelectedStoryActions.tsx`): it resumes the story's kept start in the
// kept dialog. The story's card keeps what outlives this control: the reasons
// that describe it (`./storyReasons.ts`), the launch's answer, its startup
// status and the listed session that takes the keyboard after a launch
// (`./storyLaunchHandoff.tsx`). The story's Start gate (`./storyStartGate.ts`)
// gates it.

import { keptStartNote, type KeptStart } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { StartLaunch } from "./StartLaunch.tsx";
import { useStoryLaunchHandoff } from "./storyLaunchHandoff.tsx";
import { storyStartGate } from "./storyStartGate.ts";

export function SelectedKeptStart({
  sourceId,
  entry,
  kept,
  hasOpenSession,
  launches,
}: {
  readonly sourceId: string;
  readonly entry: WorkEntry;
  readonly kept: KeptStart;
  readonly hasOpenSession: boolean;
  readonly launches: Pick<
    MachineSessions,
    "start" | "storyStartupOf" | "attemptEvidence" | "attemptOf" | "keptStartOf"
  >;
}) {
  // The card's session list consumes the handoff, so this lists none.
  const { onStart } = useStoryLaunchHandoff(launches, sourceId, entry, []);
  const { keeps, blocked, reason, attemptOf } = storyStartGate(
    launches,
    sourceId,
    entry.identity,
    hasOpenSession,
  );
  return (
    <StartLaunch
      sourceId={sourceId}
      work={entry}
      workflow="execution"
      establishesStart
      options={undefined}
      resumes={kept}
      note={keeps("execution") ? keptStartNote : undefined}
      attempt={attemptOf("execution")}
      unavailable={blocked}
      // The row's startup frame adds the story's startup status.
      unavailableReason={reason}
      onStart={onStart("execution")}
    />
  );
}
