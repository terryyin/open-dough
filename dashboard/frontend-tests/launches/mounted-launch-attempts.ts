import type { MachineAnswer } from "../../src/agentLaunch.ts";
import {
  useLaunchAttempts,
  type LaunchAttemptSource,
} from "../../src/launchAttempts.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { PageSessionHistory } from "../../src/sessionHistoryNeeds.ts";
import type { PublishedShown } from "../../src/startupReconciliation.ts";
import type { AttemptEvidence } from "../../src/startupRecoveries.ts";

const nothing = () => undefined;
const readingPublished = {
  shown: undefined,
  reading: true,
  readAfresh: nothing,
};

export function useMountedLaunchAttempts(
  machine: MachineAnswer,
  source: LaunchAttemptSource,
  answeredAsk: number,
  {
    evidence = "read",
    reread = nothing,
    readRetainedAttempt = () => Promise.resolve(undefined),
    history = { state: () => nothing },
    published = readingPublished,
  }: {
    evidence?: AttemptEvidence;
    reread?: () => void;
    readRetainedAttempt?: MachineReadSource["readRetainedAttempt"];
    history?: Pick<PageSessionHistory, "state">;
    published?: PublishedShown;
  } = {},
) {
  return useLaunchAttempts({
    source,
    observed: machine.attempts,
    readRetainedAttempt,
    keptStarts: machine.keptStarts,
    hostOperations: machine.hostOperations,
    attemptEvidence: evidence,
    answeredAsk,
    asksSoFar: () => answeredAsk,
    records: machine.records,
    history,
    reads: answeredAsk,
    reread,
    published,
  });
}
