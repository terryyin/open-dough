// One shared observation supplies sessions HTTP reads, stream revisions and
// notifications. The machine's records, attempts and catalog facts are observed
// once and projected for each audience. Fragments carry a digest, and the
// current overview and legacy history are assembled only when requested.
// A newer catalog or machine document starts a new observation. Otherwise
// viewers can share ongoing or recent work. Fresh reads wait for an observation
// started after arrival. A timed-out waiter can retry while other viewers
// continue to share the observation.

import {
  storyOf,
  type Alerts,
  type AttemptObservation,
  type KeptStart,
  type LaunchRecord,
  type LaunchWithState,
  type OfferedDefinition,
  type RunningStart,
} from "../src/agentLaunch.ts";
import type { FeedbackMaintenanceState } from "../src/feedbackMaintenanceState.ts";
import type { LocalWorkspace } from "../src/localWorkspace.ts";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import type { AgentLaunches } from "./agentLaunches.ts";
import { type SharedAnswer, SharedGzip } from "./agentLaunchResponse.ts";
import type { FeedbackMaintenanceCheck } from "./feedbackMaintenanceCheck.ts";
import { hostOperations } from "./launchHosts.ts";
import { localWorkspaces } from "./localWorkspaces.ts";
import { machineFolder } from "./localFolder.ts";
import { withStates } from "./launchStates.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { machineDocumentsRevision } from "./machineJsonStore.ts";
import {
  type AnswerFragments,
  SessionsAnswerFragments,
} from "./machineSessionsFragments.ts";
import { configuredProjects } from "./projectConfiguration.ts";
import type { SessionsAsk } from "./sessionsAdmission.ts";
import { SharedObservation } from "./sharedObservation.ts";
import { MachineSessionRevisionDelivery } from "./machineSessionRevisionDelivery.ts";
import { scopedSessionsAnswer } from "./scopedSessionsAnswer.ts";

const unanswered = `The machine's sessions were not observed within ${readWaitLimitMs / 1000} seconds. Ask again.`;

// The machine's sessions answer after its records.
type MachineSessionsRest = {
  readonly feedbackMaintenance?: FeedbackMaintenanceState | undefined;
  readonly attempts: readonly AttemptObservation[];
  readonly attemptsReadable: boolean;
  readonly hostOperations: ReturnType<typeof hostOperations>;
  readonly creations: Awaited<ReturnType<AgentLaunches["creations"]>>;
  readonly alerts: Alerts;
  readonly establishing: readonly string[];
  readonly establishingPreparation: readonly string[];
  readonly keptStarts: readonly KeptStart[];
  readonly starts: readonly RunningStart[];
  readonly definitions: readonly OfferedDefinition[];
  readonly establishingHosts: Awaited<
    ReturnType<AgentLaunches["establishingHosts"]>
  >;
  readonly sessionPolicies: Awaited<
    ReturnType<AgentLaunches["sessionPolicies"]>
  >;
  readonly workspaces: readonly LocalWorkspace[];
};

// One audience's answer of an observation.
type ObservedAnswer = {
  // The whole answer led by its revision, put together on first need.
  readonly serialized: () => string;
  // The answer to a viewer already holding this revision, as sent.
  readonly unchanged: string;
  readonly revision: string;
};

// The regular answer, with the observation's records and its history.
export type ObservedMachineSessions = ObservedAnswer &
  Pick<
    MachineSessionsReading,
    "attempts" | "attemptsReadable" | "records" | "recordsReadable"
  > & {
    readonly history: ObservedAnswer;
  };

const observedAnswer = ({
  revision,
  serialized,
}: AnswerFragments): ObservedAnswer => ({
  serialized,
  unchanged: `{"revision":${JSON.stringify(revision)},"unchanged":true}`,
  revision,
});

// What one observation reads: the records, then the answer after them.
export type MachineSessionsReading = {
  readonly records: readonly LaunchWithState[];
  // Internal evidence for scoped reads, outside the overview wire.
  readonly recordsReadable?: boolean;
} & MachineSessionsRest;

// The inputs an observation stands for: the project catalog and the
// machine-document revision.
export async function machineSessionInputs(): Promise<readonly unknown[]> {
  return [configuredProjects(), await machineDocumentsRevision()];
}

// Observe the story sessions the machine shows.
export async function observedMachineRecords(
  kept: ReadonlyMap<string, readonly LaunchRecord[]> | undefined,
) {
  const stored = configuredProjects().flatMap(({ id }) => kept?.get(id) ?? []);
  const visible = stored.filter(
    ({ request }) => storyOf(request) !== undefined,
  );
  const records = await withStates(machineFolder(), visible, "recurring");
  return { records, recordsReadable: kept !== undefined };
}

// The machine's sessions as `launches` and the server's state read them now.
export async function readMachineSessions(
  launches: AgentLaunches,
  alerts: () => Alerts,
  maintenance: Pick<FeedbackMaintenanceCheck, "state">,
): Promise<MachineSessionsReading> {
  const { attempts, readable } = await launches.attempts();
  const { records, recordsReadable } = await launches.machineObservation();
  const feedbackMaintenance = maintenance.state(records, attempts);
  return {
    records,
    recordsReadable,
    ...(feedbackMaintenance !== undefined && { feedbackMaintenance }),
    attempts,
    attemptsReadable: readable,
    hostOperations: hostOperations(),
    creations: await launches.creations(),
    alerts: alerts(),
    establishing: await launches.establishingProjects(),
    establishingPreparation: await launches.establishingPreparation(),
    keptStarts: await launches.keptStarts(),
    starts: launches.runningStarts(),
    definitions: await launches.offeredDefinitions(),
    establishingHosts: await launches.establishingHosts(),
    sessionPolicies: await launches.sessionPolicies(),
    workspaces: await localWorkspaces(),
  };
}

export class MachineSessionObservation {
  private readonly shared: SharedObservation<ObservedMachineSessions>;
  private readonly revisions: MachineSessionRevisionDelivery;
  // Each audience's latest full answer gzip-encoded, shared by its viewers.
  private readonly encoded = {
    overview: new SharedGzip(),
    history: new SharedGzip(),
  };

  // Each observation reads through `read` under the current `inputs`.
  constructor(
    read: () => Promise<MachineSessionsReading>,
    private readonly inputs: () => Promise<readonly unknown[]>,
    private readonly limits: {
      readonly waitMs: number;
      readonly reuseMs: number;
    },
  ) {
    const fragments = new SessionsAnswerFragments();
    this.revisions = new MachineSessionRevisionDelivery(
      (signal) => this.observed(signal),
      limits.reuseMs,
    );
    this.shared = new SharedObservation<ObservedMachineSessions>(
      async () => {
        const { recordsReadable = true, ...reading } = await read();
        const { overview, history } = fragments.answers(reading);
        return {
          ...observedAnswer(overview),
          records: reading.records,
          recordsReadable,
          attempts: reading.attempts,
          attemptsReadable: reading.attemptsReadable,
          history: observedAnswer(history),
        };
      },
      () => limits.reuseMs,
      ({ revision }) => {
        this.revisions.settled(revision);
      },
    );
  }

  get subscribeRevision() {
    return this.revisions.subscribe;
  }

  closeRevisionDelivery(): void {
    this.revisions.close();
  }

  // The shared observation, or a retryable refusal past the read wait. A
  // waiter whose `signal` ends is refused too; nobody hears that answer.
  // When `fresh`, only an observation begun after this demand arrived may
  // answer it.
  async observed(
    signal: AbortSignal,
    fresh = false,
  ): Promise<ObservedMachineSessions> {
    const inputs = await this.inputs();
    if (signal.aborted) throw new RefusedRequest(503, unanswered);
    const demanded = await this.shared.demand(
      inputs,
      this.limits.waitMs,
      signal,
      fresh,
    );
    if (demanded.kind === "observed") return demanded.value;
    throw new RefusedRequest(503, unanswered);
  }

  // The serialized answer the viewer's audience asks for, whose wait ends
  // with `signal`: only that it is unchanged when the viewer holds that
  // answer's revision, and otherwise in full with its gzip encoding, shared
  // by every viewer of that revision. When `fresh`, the answer comes from an
  // observation begun after this ask.
  async answerFor(
    ask: SessionsAsk,
    signal: AbortSignal,
  ): Promise<SharedAnswer> {
    const observed = await this.observed(signal, ask.fresh);
    const { audience, held } = ask;
    if (audience === "attempt" || audience === "session")
      return {
        serialized: JSON.stringify(scopedSessionsAnswer(ask, observed)),
      };
    const asked = audience === "history" ? observed.history : observed;
    if (asked.revision === held) return { serialized: asked.unchanged };
    return {
      serialized: asked.serialized(),
      gzipped: this.encoded[audience].of(asked.revision, asked.serialized),
    };
  }

  // The observation's records, for the notification observer.
  async machineSessions(
    signal: AbortSignal,
  ): Promise<readonly LaunchWithState[]> {
    return (await this.observed(signal)).records;
  }
}
