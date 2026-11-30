// A story's Starts, shown by its card (`./StoryCardLaunches.tsx`) and by the
// Dashboard action row for the selected Backlog story
// (`./SelectedStoryStarts.tsx`), both gated by one rule
// (`./storyStartGate.ts`). Backlog offers each workflow's Start; Taken resumes
// its kept execution.

import type { LaunchChoices, LaunchWorkflow } from "./agentLaunch.ts";
import {
  keptStartNote,
  launchWorkflowNames,
  launchWorkflows,
} from "./agentLaunch.ts";
import { keyboardRestsOn } from "./launchHandoff.ts";
import { sessionKey } from "./sessionReference.ts";
import { StartLaunch } from "./StartLaunch.tsx";
import { storyCard } from "./storyCardFocus.ts";
import { announceStoryLaunch } from "./storyLaunchedHere.ts";
import { startGateOf, type StoryStartsOf } from "./storyStartGate.ts";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";

export function StoryStarts({
  label,
  inDashboardActions = false,
  ...of
}: StoryStartsOf & {
  // The name of the group the Starts are in.
  readonly label: string;
  readonly inDashboardActions?: boolean;
}) {
  const { sourceId, entry, launches, offersStart } = of;
  const gate = startGateOf(of);
  const { keptStart, unavailable, resumesOf, attemptOf } = gate;
  if (keptStart === undefined && !offersStart) return null;
  const onStart =
    (workflow: LaunchWorkflow) =>
    (choices: LaunchChoices): Promise<StartAnswer> =>
      launches.start(sourceId, entry, workflow, choices, (record) => {
        if (keyboardRestsOn(storyCard(entry.identity)))
          announceStoryLaunch(
            sourceId,
            entry.identity,
            sessionKey(record.session),
          );
      });
  return (
    <div
      className={
        inDashboardActions
          ? "selected-story-actions"
          : "story-card-action-group story-card-launch-group"
      }
      role="group"
      aria-label={label}
    >
      {keptStart !== undefined && (
        <StartLaunch
          sourceId={sourceId}
          work={entry}
          workflow="execution"
          establishesStart
          options={undefined}
          resumes={keptStart}
          note={unavailable ? undefined : keptStartNote}
          attempt={attemptOf("execution")}
          unavailable={gate.startBlocked}
          unavailableReason={gate.startBlockedReason}
          onStart={onStart("execution")}
          inDashboardActions={inDashboardActions}
        />
      )}
      {offersStart &&
        launchWorkflowNames.map((workflow) => (
          <StartLaunch
            sourceId={sourceId}
            key={workflow}
            onHostChanged={launches.rereadOffers}
            work={entry}
            workflow={workflow}
            establishesStart={(host) =>
              launches.establishesStart(sourceId, workflow, host)
            }
            options={(host) => launches.optionsOffer(sourceId, workflow, host)}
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
            unavailable={gate.startUnavailable(workflow)}
            unavailableReason={gate.startUnavailableReason(workflow)}
            onStart={onStart(workflow)}
            inDashboardActions={inDashboardActions}
          />
        ))}
    </div>
  );
}
