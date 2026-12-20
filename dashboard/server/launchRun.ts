// An accepted launch attempt's run (`./launchAttemptOwner.ts`): its workflow
// start, then the common native launch/recovery lifetime
// (`./nativeSessionRun.ts`), which preserves the original request and
// established facts while its host owns native input and reconciliation.
import { isCloudRequest, type LaunchResult } from "../src/agentLaunch.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { publicationOf, started, startTimeoutMs } from "./launchStart.ts";
import { pendingInputRecord } from "./launchRecordStore.ts";
import { startStore } from "./startStore.ts";
import {
  publicationRecordingFailure,
  settleSessionResult,
} from "./sessionStartSettlement.ts";
import {
  launchRecordTitle,
  recordedRequest,
  withStartPolicy,
} from "./hostLaunch.ts";
import type { OwnedAttempt } from "./ownedAttempts.ts";
import type { AttemptRunNotes } from "./launchAttemptSettlement.ts";
import { attemptWorker } from "./launchAttemptWorker.ts";
import { establishedFacts } from "./startLaunch.ts";
import type { StoryStartInputs } from "./startWorkflows.ts";
import type { StartProgress } from "./startProgress.ts";
import { machineLaunch } from "./launchPreAcceptance.ts";
import {
  prepareAttemptReporting,
  refuseIncompleteKnownReporting,
} from "./launchReportingPreparation.ts";
import { takeTerminalHandoff, withTerminalHandoff } from "./terminalHandoff.ts";
import { launchWait } from "./launchWait.ts";
import { cloudSubmission } from "./cloudSubmission.ts";
import type { SubmissionCheckout } from "./submissionCheckout.ts";
import { storyOf } from "../src/launchWorkflow.ts";
import {
  nativeSessionRun,
  type NativeSessionServices,
} from "./nativeSessionRun.ts";

// What the server lends each attempt's run, including the owner that notes
// its changing state when the run belongs to a settlement.
export type AttemptRunServices = NativeSessionServices & {
  readonly progress: StartProgress;
  readonly notes?: Partial<AttemptRunNotes>;
  readonly start?: typeof started;
  // The installed start command call, `runStartCommand` unless supplied.
  readonly command?: StoryStartInputs["command"];
};

// Runs the attempt and settles its retained session establishment.
export async function attemptRun(
  source: PublishedSource,
  own: OwnedAttempt,
  services: AttemptRunServices,
): Promise<LaunchResult> {
  const result = await startedRun(source, own, services);
  return settleSessionResult(source, own.request, own.attempt.id, result);
}

function refusedUnboundStart(subject: string): LaunchResult {
  const explanation = `${subject} has no verified story. Nothing was launched.`;
  return { kind: "failed", reason: "start-refused", explanation };
}

async function startedRun(
  source: PublishedSource,
  own: OwnedAttempt,
  services: AttemptRunServices,
): Promise<LaunchResult> {
  const owned = own;
  const { controller, attempt } = owned;
  const {
    progress,
    notes,
    machine = machineLaunch,
    start: startWorkflow = started,
  } = services;
  const noteWorker = notes?.worker;
  const { request } = owned;
  if (
    request.workflow === "ad-hoc" &&
    request.followUp !== undefined &&
    request.followUp.storyIdentity === undefined
  )
    return refusedUnboundStart("The retained follow-up");
  const attachTerminal = takeTerminalHandoff(attempt.id);
  const folder = machine.checkout(source);
  const began = new Date(attempt.acceptedAt);
  const requested = recordedRequest(request, began);
  const pending = pendingInputRecord(
    await machine.attempts.keptRecords(source.id),
    request,
  );
  const refused = await refuseIncompleteKnownReporting(
    source,
    request,
    folder,
    attempt,
    pending,
    machine.keptStart,
  );
  if (refused !== undefined) return refused;
  const start =
    pending === undefined && !isCloudRequest(request)
      ? await startWorkflow(
          source,
          request,
          folder,
          progress,
          {
            store: machine.startStore ?? startStore,
            env: process.env,
            warningMs: startTimeoutMs(),
            command: services.command,
          },
          attempt.id,
          notes?.slow,
          noteWorker === undefined
            ? undefined
            : (pid) => noteWorker(attemptWorker("start", pid)),
          began,
        )
      : ({ kind: "none" } as const);
  let endWait: (() => void) | undefined;
  let checkout: SubmissionCheckout | undefined;
  try {
    const publication =
      pending !== undefined && attempt.publication.kind === "published"
        ? attempt.publication
        : publicationOf(start, pending);
    try {
      await notes?.publication?.(publication);
    } catch (error) {
      return publicationRecordingFailure(start, publication, error);
    }
    if (start.kind === "stopped") return start.result;
    const baseRecording =
      pending?.request ??
      (start.kind === "established"
        ? withStartPolicy(requested, start.policy)
        : start.kind === "session" &&
            start.publication.kind === "published" &&
            requested.workflow === "ad-hoc"
          ? {
              ...requested,
              storyIdentity: start.publication.identity,
              title: launchRecordTitle(start.storyTitle ?? requested.title),
            }
          : requested);
    if (storyOf(baseRecording) === undefined)
      return refusedUnboundStart("This start");
    const kept = pending?.request.reporting ?? attempt.reporting;
    const preparedReporting = await prepareAttemptReporting(
      owned.attempt,
      start,
      folder,
      pending,
      kept,
    );
    if (preparedReporting.kind === "failed") return preparedReporting.result;
    const prepared = preparedReporting.prepared;
    const reporting = prepared?.reporting;
    if (prepared !== undefined) {
      // Kept before this server answers it.
      const withReporting = { ...owned.attempt, ...prepared };
      await machine.attempts.keepAttempt(withReporting);
      owned.attempt = withReporting;
    }
    const recording =
      reporting === undefined ? baseRecording : { ...baseRecording, reporting };
    await noteWorker?.(attemptWorker("launch"));
    if (pending === undefined && isCloudRequest(recording)) {
      const submission = await cloudSubmission(
        source,
        recording.cloudRevision,
        controller.signal,
      );
      if (submission.kind === "failed") return submission;
      checkout = submission.checkout;
    }
    endWait = launchWait(() => {
      controller.abort();
    });
    return await withTerminalHandoff(attachTerminal, () =>
      nativeSessionRun(
        source,
        recording,
        folder,
        began,
        start,
        controller,
        services,
        pending,
        checkout,
      ),
    );
  } finally {
    endWait?.();
    // A connected client keeps it until that client closes.
    void checkout?.release();
    if (start.kind === "established") {
      progress
        .for(start.workflow.workflow)
        .clear(source.id, establishedFacts(start.handoff.established).identity);
    }
  }
}
