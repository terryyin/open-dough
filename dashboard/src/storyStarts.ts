// A story's kept or running start among those the machine's latest sessions
// read answered (`./agentLaunches.ts`), by project, identity and workflow.
import type { KeptStart, LaunchWorkflow, RunningStart } from "./agentLaunch.ts";
import type { ReadSessions } from "./readSessions.ts";

type StoryStart = {
  readonly source: string;
  readonly identity: string;
  readonly workflow: LaunchWorkflow;
};

const startOf =
  <Start extends StoryStart>(starts: readonly Start[]) =>
  (sourceId: string, identity: string, workflow: LaunchWorkflow) =>
    starts.find(
      (start) =>
        start.workflow === workflow &&
        start.source === sourceId &&
        start.identity === identity,
    );

export function storyStarts(
  kept: readonly KeptStart[],
  running: readonly RunningStart[],
): Pick<ReadSessions, "keptStartOf" | "runningStartOf"> {
  return { keptStartOf: startOf(kept), runningStartOf: startOf(running) };
}
