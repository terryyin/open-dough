// A story card's launch facts: startup status, the reasons the story's Starts
// are described by (`./storyStartGate.ts`), a Taken story's kept Start
// (`./StoryStarts.tsx`), the answers no Start on the card shows, creation
// entries and Session entries. A launch focuses its entry.

import { launchWorkflowNames, openSessionStartReason } from "./agentLaunch.ts";
import { storyCardAssignmentsOf } from "./agentAssignments.ts";
import { StartupStatus } from "./StartupStatus.tsx";
import { CreationEntry } from "./CreationEntry.tsx";
import { StoryCardSessions } from "./StoryCardSessions.tsx";
import { LaunchProblemAnswer } from "./LaunchProblemAnswer.tsx";
import { useStoryLaunchedHere } from "./storyLaunchedHere.ts";
import { startGateOf, type StoryStartsOf } from "./storyStartGate.ts";
import { KeptStoryStart } from "./StoryStarts.tsx";
import { storyCardIds } from "./storyCardIds.ts";

export function StoryCardLaunches(of: StoryStartsOf) {
  const {
    sourceId,
    entry,
    launches,
    offersStart,
    dependencyProblem,
    statusId,
  } = of;
  // The session the developer's own launch from this card just listed.
  const launchedHere = useStoryLaunchedHere(sourceId, entry.identity);
  const {
    sessions,
    hasOpenSession,
    keptStart,
    startup,
    unread,
    sessionOpenId,
    dependencyBlocksStart,
    dependencyId,
    attemptOf,
  } = startGateOf(of);
  // The answers of this page's launches that no Start on the card shows.
  const unshown = launchWorkflowNames.flatMap((workflow) => {
    if (workflow === "execution" && keptStart !== undefined) return [];
    const attempt = attemptOf(workflow);
    return attempt === undefined || attempt.kind === "starting"
      ? []
      : [{ workflow, problem: attempt }];
  });
  return (
    <>
      {startup !== undefined && (
        <div id={statusId} className="story-card-startup-status">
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
      {unread !== undefined && (
        <p
          id={unread}
          className="visually-hidden story-card-launch-evidence-reason"
        >
          Unavailable until this dashboard reads this machine&apos;s launch
          evidence.
        </p>
      )}
      {hasOpenSession && (
        <p
          id={sessionOpenId}
          className="visually-hidden story-card-session-open-reason"
        >
          {openSessionStartReason}
        </p>
      )}
      {offersStart && dependencyBlocksStart && (
        <p id={dependencyId} className="dependency-start-reason">
          {dependencyProblem}
        </p>
      )}
      {!offersStart && <KeptStoryStart {...of} />}
      {unshown.map(({ workflow, problem }) => (
        <LaunchProblemAnswer
          key={workflow}
          id={storyCardIds(entry.identity).launchAnswer(workflow)}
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
      />
    </>
  );
}
