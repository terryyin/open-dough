// The selected Taken story's Start execution in the Dashboard actions
// (`./SelectedStoryActions.tsx`): it resumes the story's kept start in the
// kept dialog. The story's card keeps what outlives this control: the reasons
// that describe it (`./storyReasons.ts`), the launch's answer, its startup
// status and the listed session that takes the keyboard after a launch
// (`./storyLaunchHandoff.tsx`). The story's Start gate (`./storyStartGate.ts`)
// gates it.

import { keptStartNote, type KeptStart } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { openDialogFromActivation } from "./launchDialogLauncher.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { StartLaunch } from "./StartLaunch.tsx";
import { startIcons } from "./startLaunchIcons.ts";
import { useStoryLaunchHandoff } from "./storyLaunchHandoff.tsx";
import { storyReasonIds } from "./storyReasons.ts";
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
    "start" | "storyStartupOf" | "attemptEvidence" | "attemptOf"
  >;
}) {
  // The card's session list consumes the handoff, so this lists none.
  const { onStart } = useStoryLaunchHandoff(launches, sourceId, entry, []);
  const ids = storyReasonIds(entry.identity);
  const { startup, blocked, reason, attemptOf } = storyStartGate(
    launches,
    sourceId,
    entry.identity,
    hasOpenSession,
  );
  const attempt = attemptOf("execution");
  // The card shows the answer; the row passes only a starting attempt, which
  // times the keyboard's handoff to the card.
  const answered = attempt !== undefined && attempt.kind !== "starting";
  // The row's startup frame adds the story's startup status.
  const reasons = [
    reason,
    answered ? `${ids.answer}-execution` : undefined,
  ].filter((id) => id !== undefined);
  return (
    <StartLaunch
      sourceId={sourceId}
      work={entry}
      workflow="execution"
      establishesStart
      options={undefined}
      resumes={kept}
      note={startup === undefined ? keptStartNote : undefined}
      attempt={answered ? undefined : attempt}
      unavailable={blocked}
      unavailableReason={reasons.length > 0 ? reasons.join(" ") : undefined}
      onStart={onStart("execution")}
      trigger={({
        workflow,
        label,
        launcher,
        note,
        noteId,
        described,
        unavailable,
        openDialog,
      }) => (
        <DashboardActionButton
          name={label}
          icon={startIcons[workflow]}
          ref={launcher}
          aria-haspopup="dialog"
          aria-describedby={described}
          disabled={unavailable}
          {...openDialogFromActivation(openDialog, unavailable)}
        >
          {note !== undefined && (
            <span id={noteId} hidden>
              {note}
            </span>
          )}
        </DashboardActionButton>
      )}
    />
  );
}
