// A story's Starts, gated by one rule (`./storyStartGate.ts`). The Dashboard
// action row offers each workflow's Start for the selected Backlog story
// (`./SelectedStoryStarts.tsx`), described by the answers its card shows; a
// Taken card resumes its kept execution (`./StoryCardLaunches.tsx`), with its
// answer below it.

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
import { storyCardIds } from "./storyCardIds.ts";
import { announceStoryLaunch } from "./storyLaunchedHere.ts";
import { startGateOf, type StoryStartsOf } from "./storyStartGate.ts";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";

type StartsOf = Omit<StoryStartsOf, "offersStart">;

// Starts a workflow's launch. A launch made while the keyboard rests on the
// story's card asks the card to focus the session it lists.
function startOf({ sourceId, entry, launches }: StartsOf) {
  return (workflow: LaunchWorkflow) =>
    (choices: LaunchChoices): Promise<StartAnswer> =>
      launches.start(sourceId, entry, workflow, choices, (record) => {
        if (keyboardRestsOn(storyCard(entry.identity)))
          announceStoryLaunch(
            sourceId,
            entry.identity,
            sessionKey(record.session),
          );
      });
}

// The selected Backlog story's Start for each workflow, in the row's form.
export function StoryStarts(of: StartsOf) {
  const { sourceId, entry, launches } = of;
  const gate = startGateOf({ ...of, offersStart: true });
  const { unavailable, resumesOf } = gate;
  const onStart = startOf(of);
  return (
    <div
      className="selected-story-actions"
      role="group"
      aria-label="Selected story actions"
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
          attempt={gate.attemptOf(workflow)}
          unavailable={gate.startUnavailable(workflow)}
          unavailableReason={gate.startUnavailableReason(workflow)}
          answerId={storyCardIds(entry.identity).launchAnswer(workflow)}
          onStart={onStart(workflow)}
          inDashboardActions
        />
      ))}
    </div>
  );
}

// A Taken card's Start that resumes its kept execution, when it keeps one.
export function KeptStoryStart(of: StartsOf) {
  const { sourceId, entry } = of;
  const gate = startGateOf({ ...of, offersStart: false });
  const { keptStart, unavailable } = gate;
  if (keptStart === undefined) return null;
  return (
    <div
      className="story-card-action-group story-card-launch-group"
      role="group"
      aria-label="Launch actions"
    >
      <StartLaunch
        sourceId={sourceId}
        work={entry}
        workflow="execution"
        establishesStart
        options={undefined}
        resumes={keptStart}
        note={unavailable ? undefined : keptStartNote}
        attempt={gate.attemptOf("execution")}
        unavailable={gate.startBlocked}
        unavailableReason={gate.startBlockedReason}
        onStart={startOf(of)("execution")}
      />
    </div>
  );
}
