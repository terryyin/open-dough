// The selected Backlog story's Starts in the Dashboard actions
// (`./SelectedStoryActions.tsx`): each workflow's Start, which resumes the
// story's kept preparation or one-shot execution when it keeps one. The
// story's Start gate (`./storyStartGate.ts`) gates them, and dependencies
// gate a new execution. The story's card keeps what outlives these controls:
// the reasons that describe them (`./storyReasons.ts`), their launches'
// answers, the startup status and the listed session that takes the keyboard
// after a launch (`./storyLaunchHandoff.tsx`).

import {
  keptStartNote,
  launchWorkflows,
  type LaunchWorkflow,
} from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { LaunchOffers } from "./launchOffers.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { StartLaunch } from "./StartLaunch.tsx";
import { useStoryLaunchHandoff } from "./storyLaunchHandoff.tsx";
import { storyReasonIds } from "./storyReasons.ts";
import { dependencyBlocksStart, storyStartGate } from "./storyStartGate.ts";

// The toolbar reads a story's refinement before its execution.
const toolbarWorkflows = [
  "refinement",
  "execution",
] as const satisfies readonly LaunchWorkflow[];

export function SelectedBacklogStarts({
  sourceId,
  entry,
  hasOpenSession,
  dependencyProblem,
  launches,
}: {
  readonly sourceId: string;
  readonly entry: WorkEntry;
  readonly hasOpenSession: boolean;
  // Why dependencies make a new execution unavailable (`./startEligibility.ts`).
  readonly dependencyProblem: string | undefined;
  readonly launches: LaunchOffers &
    Pick<MachineSessions, "rereadOffers" | "keptStartOf" | "start"> &
    Pick<MachineSessions, "storyStartupOf" | "attemptEvidence" | "attemptOf">;
}) {
  // The card's session list consumes the handoff, so this lists none.
  const { onStart } = useStoryLaunchHandoff(launches, sourceId, entry, []);
  const ids = storyReasonIds(entry.identity);
  const gate = storyStartGate(
    launches,
    sourceId,
    entry.identity,
    hasOpenSession,
  );
  const dependencyBlocks = dependencyBlocksStart(
    launches,
    sourceId,
    entry,
    dependencyProblem,
  );
  const startOf = (workflow: LaunchWorkflow) => {
    const resumes = launches.keptStartOf(sourceId, entry.identity, workflow);
    // Dependencies also gate a new execution; an open session's reason
    // comes first. The row's startup frame adds the story's startup status.
    const dependencyNamed = workflow === "execution" && dependencyBlocks;
    return {
      resumes,
      note: gate.keeps(workflow)
        ? keptStartNote
        : launchWorkflows[workflow].note(entry),
      attempt: gate.attemptOf(workflow),
      unavailable: gate.blocked || dependencyNamed,
      unavailableReason:
        !hasOpenSession && dependencyNamed ? ids.dependencies : gate.reason,
    };
  };
  return toolbarWorkflows.map((workflow) => {
    const { resumes, ...start } = startOf(workflow);
    return (
      <StartLaunch
        key={workflow}
        sourceId={sourceId}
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
        {...(resumes === undefined ? {} : { resumes })}
        {...start}
        onStart={onStart(workflow)}
      />
    );
  });
}
