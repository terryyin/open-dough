// A story card's launch facts: its startup status, whether this machine keeps
// a start of the story, the reasons the story's Starts in the Dashboard
// actions are described by (`./storyReasons.ts`, `./SelectedBacklogStarts.tsx`,
// `./SelectedKeptStart.tsx`), the answers of those Starts, creation entries
// and Session entries. Open sessions and
// startup evidence gate every Start (`./storyStartGate.ts`), and a launch
// focuses its entry (`./storyLaunchHandoff.tsx`).

import type { WorkEntry } from "./publishedWork.ts";
import {
  keptStartNote,
  storyCardSessionsOf,
  launchWorkflowNames,
  openSessionStartReason,
} from "./agentLaunch.ts";
import { storyCardAssignmentsOf } from "./agentAssignments.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { StartupStatus } from "./StartupStatus.tsx";
import { CreationEntry } from "./CreationEntry.tsx";
import { StoryCardSessions } from "./StoryCardSessions.tsx";
import { LaunchProblemAnswer } from "./LaunchProblemAnswer.tsx";
import { useStoryLaunchHandoff } from "./storyLaunchHandoff.tsx";
import { storyReasonIds } from "./storyReasons.ts";
import { dependencyBlocksStart, storyStartGate } from "./storyStartGate.ts";
import { sessionKey } from "./sessionReference.ts";
import type { LaunchOffers } from "./launchOffers.ts";

export function StoryCardLaunches({
  sourceId,
  entry,
  launches,
  terminalInRow,
  dependencyProblem,
}: {
  // The project whose work item the card shows.
  sourceId: string;
  entry: WorkEntry;
  launches: LaunchOffers &
    Pick<MachineSessions, "launched" | "creations" | "rereadOffers"> &
    Pick<MachineSessions, "keptStartOf" | "runningStartOf" | "storyStartupOf"> &
    Pick<MachineSessions, "attemptEvidence" | "attemptOf" | "start">;
  // Set on a Taken story's card (`./StoryCardSessions.tsx`).
  terminalInRow: boolean;
  // Why dependencies make a Backlog story's new execution unavailable
  // (`./startEligibility.ts`); a Taken story's card has none.
  dependencyProblem: string | undefined;
}) {
  const sessions = storyCardSessionsOf(
    launches.launched,
    sourceId,
    entry.identity,
  );
  const { launchedHere } = useStoryLaunchHandoff(
    launches,
    sourceId,
    entry,
    sessions.map((record) => sessionKey(record.session)),
  );
  const ids = storyReasonIds(entry.identity);
  const hasOpenSession = sessions.length > 0;
  const gate = storyStartGate(
    launches,
    sourceId,
    entry.identity,
    hasOpenSession,
  );
  const { startup, attemptOf } = gate;
  // The answers of this page's launches, which the story's Starts in the
  // Dashboard actions are described by.
  const answers = launchWorkflowNames.flatMap((workflow) => {
    const attempt = attemptOf(workflow);
    return attempt === undefined || attempt.kind === "starting"
      ? []
      : [{ workflow, problem: attempt }];
  });
  return (
    <>
      {startup !== undefined && (
        <div id={ids.status} className="story-card-startup-status">
          <StartupStatus
            startup={startup}
            running={launches.runningStartOf(
              sourceId,
              entry.identity,
              startup.workflow,
            )}
            establishesStart={launches.establishesStart(
              sourceId,
              startup.workflow,
              startup.host,
            )}
          />
        </div>
      )}
      {launchWorkflowNames.some(gate.keeps) && <p>{keptStartNote}</p>}
      {gate.unread && (
        <p
          id={ids.evidence}
          className="visually-hidden story-card-launch-evidence-reason"
        >
          Unavailable until this dashboard reads this machine&apos;s launch
          evidence.
        </p>
      )}
      {hasOpenSession && (
        <p
          id={ids.sessionOpen}
          className="visually-hidden story-card-session-open-reason"
        >
          {openSessionStartReason}
        </p>
      )}
      {dependencyBlocksStart(launches, sourceId, entry, dependencyProblem) && (
        <p id={ids.dependencies} className="dependency-start-reason">
          {dependencyProblem}
        </p>
      )}
      {answers.map(({ workflow, problem }) => (
        <LaunchProblemAnswer
          key={workflow}
          id={ids.answer(workflow)}
          problem={problem}
        />
      ))}
      {launches.creations
        .filter(
          (record) =>
            record.request.source === sourceId &&
            "identity" in record.request &&
            record.request.identity === entry.identity,
        )
        .map((record) => (
          <CreationEntry key={record.launchedAt} record={record} />
        ))}
      <StoryCardSessions
        sessions={sessions}
        launchedHere={launchedHere}
        storyCardAssignments={storyCardAssignmentsOf(entry)}
        terminalInRow={terminalInRow}
      />
    </>
  );
}
