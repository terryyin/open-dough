// Backlog offers each workflow's Start; a Taken story resumes its kept
// workspace from the Dashboard actions (`./SelectedKeptStart.tsx`), and its
// card keeps the reasons, answer and startup status that control reads.
// Open sessions and startup evidence gate both, and a launch focuses its entry.

import type { LaunchWorkflow } from "./agentLaunch.ts";
import type { WorkEntry } from "./publishedWork.ts";
import {
  storyCardSessionsOf,
  publicationRecordingStopped,
  keptStartNote,
  launchWorkflowNames,
  launchWorkflows,
  openSessionStartReason,
} from "./agentLaunch.ts";
import { storyCardAssignmentsOf } from "./agentAssignments.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { StartLaunch } from "./StartLaunch.tsx";
import { StartupStatus } from "./StartupStatus.tsx";
import { CreationEntry } from "./CreationEntry.tsx";
import { StoryCardSessions } from "./StoryCardSessions.tsx";
import { LaunchProblemAnswer } from "./LaunchProblemAnswer.tsx";
import { useStoryLaunchHandoff } from "./storyLaunchHandoff.tsx";
import { storyReasonIds } from "./storyReasons.ts";
import { storyStartGate } from "./storyStartGate.ts";
import { sessionKey } from "./sessionReference.ts";
import type { LaunchOffers } from "./launchOffers.ts";

export function StoryCardLaunches({
  sourceId,
  entry,
  launches,
  offersStart,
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
  // Backlog offers every workflow; Taken offers none on its card.
  offersStart: boolean;
  // Set on a Taken story's card (`./StoryCardSessions.tsx`).
  terminalInRow: boolean;
  // Why dependencies make a new execution unavailable (`./startEligibility.ts`).
  dependencyProblem: string | undefined;
}) {
  const sessions = storyCardSessionsOf(
    launches.launched,
    sourceId,
    entry.identity,
  );
  const { launchedHere, onStart } = useStoryLaunchHandoff(
    launches,
    sourceId,
    entry,
    sessions.map((record) => sessionKey(record.session)),
  );
  const ids = storyReasonIds(entry.identity);
  const hasOpenSession = sessions.length > 0;
  const keptPreparation = offersStart
    ? launches.keptStartOf(sourceId, entry.identity, "refinement")
    : undefined;
  // A one-shot execution publishes no Take, so its kept start stays on the
  // Backlog card.
  const keptOneShot = offersStart
    ? launches.keptStartOf(sourceId, entry.identity, "execution")
    : undefined;
  // The kept start a workflow's Start resumes, if any.
  const resumesOf = (workflow: LaunchWorkflow) => {
    const kept = workflow === "refinement" ? keptPreparation : keptOneShot;
    return kept === undefined ? {} : { resumes: kept };
  };
  const gate = storyStartGate(
    launches,
    sourceId,
    entry.identity,
    hasOpenSession,
  );
  const { startup } = gate;
  const unavailable = startup !== undefined;
  // A recording stop also keeps its failed answer beside Start.
  const attemptOf = (workflow: LaunchWorkflow) => {
    const attempt = startup?.attempt;
    if (
      publicationRecordingStopped(attempt) &&
      attempt.request.workflow === workflow
    )
      return attempt.outcome;
    return gate.attemptOf(workflow);
  };
  // Dependencies gate a new execution, not continuation of a kept one-shot.
  const dependencyBlocksStart =
    keptOneShot === undefined && dependencyProblem !== undefined;
  const dependencyId = ids.dependencies;
  // Dependencies also gate a fresh Backlog execution; an open session's reason
  // comes first.
  const dependencyNamed = (workflow: LaunchWorkflow) =>
    workflow === "execution" && dependencyBlocksStart;
  const startUnavailable = (workflow: LaunchWorkflow) =>
    gate.blocked || dependencyNamed(workflow);
  const startUnavailableReason = (workflow: LaunchWorkflow) =>
    !hasOpenSession && dependencyNamed(workflow) ? dependencyId : gate.reason;
  // The answers of this page's launches that no Start on the card shows.
  const unshown = launchWorkflowNames.flatMap((workflow) => {
    if (offersStart) return [];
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
      {offersStart && dependencyBlocksStart && (
        <p id={dependencyId} className="dependency-start-reason">
          {dependencyProblem}
        </p>
      )}
      {offersStart && (
        <div
          className="story-card-action-group story-card-launch-group"
          role="group"
          aria-label="Launch actions"
        >
          {launchWorkflowNames.map((workflow) => (
            <StartLaunch
              sourceId={sourceId}
              key={workflow}
              onHostChanged={launches.rereadOffers}
              work={entry}
              workflow={workflow}
              establishesStart={(host) =>
                launches.establishesStart(sourceId, workflow, host)
              }
              options={(host) =>
                launches.optionsOffer(sourceId, workflow, host)
              }
              sessionPolicy={(host) =>
                launches.sessionPolicyOffer(sourceId, workflow, host)
              }
              {...resumesOf(workflow)}
              note={
                "resumes" in resumesOf(workflow) && !unavailable
                  ? keptStartNote
                  : launchWorkflows[workflow].note(entry)
              }
              attempt={attemptOf(workflow)}
              unavailable={startUnavailable(workflow)}
              unavailableReason={startUnavailableReason(workflow)}
              onStart={onStart(workflow)}
            />
          ))}
        </div>
      )}
      {unshown.map(({ workflow, problem }) => (
        <LaunchProblemAnswer
          key={workflow}
          id={`${ids.answer}-${workflow}`}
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
