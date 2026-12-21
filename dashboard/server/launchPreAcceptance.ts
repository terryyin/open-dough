// What a launch, or a kept attempt's continuation, is answered before it is
// accepted (`./agentLaunches.ts`), with nothing started: a missing project
// folder, a host's creation awaiting reconciliation (`./launchCreation.ts`),
// or the start's own pre-launch answer (`./launchStart.ts`).

import { cloudName } from "../src/cloudStory.ts";
import {
  isCloudRequest,
  policyOf,
  recordedWorkspace,
  unattachedPolicyOf,
  type AgentLaunchRequest,
  type ExistingChangesFound,
  type SessionPolicy,
} from "../src/agentLaunch.ts";
import type { BaseCiFound } from "../src/baseCiConfirmation.ts";
import type { StopUnconfirmedFound } from "../src/sessionStop.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { existingChanges } from "./executionCheckoutChanges.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { baseCiStartAnswer } from "./baseCiStartGate.ts";
import { recordedRequest } from "./hostLaunch.ts";
import {
  startStillRunning,
  type Unaccepted,
} from "./launchAttemptConflicts.ts";
import { runsSessionStart } from "./unattachedStartScript.ts";
import type { StartProgress } from "./startProgress.ts";
import { creationProblem } from "./launchCreation.ts";
import { launchHost } from "./launchHosts.ts";
import {
  creationOf,
  pendingInputRecord,
  readableRecordsByProject,
} from "./launchRecordStore.ts";
import { executionCheckout } from "./executionCheckout.ts";
import {
  machineLandingStores,
  type LandingStores,
} from "./launchLandingReporting.ts";
import { folderExists, localFolder, type LocalFolder } from "./localFolder.ts";
import { machineDashboardDirectory } from "./machineHome.ts";
import { requireStartHost } from "./startLaunch.ts";
import { keptStart, removeLaunchedStart } from "./startStore.ts";
import { storyNotes } from "./storyNotes.ts";
import { startOf, type StoryStartInputs } from "./startWorkflows.ts";

// The workspace a new launch would write in, where that is known before
// acceptance: the machine's execution checkout, or a kept start's workspace
// it resumes. A fresh isolated workspace is new, so it names none here.
async function replacementWorkspace(
  source: PublishedSource,
  request: AgentLaunchRequest,
  machine: LaunchMachine,
): Promise<string | undefined> {
  const folder = machine.checkout(source);
  if (request.workflow === "ad-hoc") {
    return unattachedPolicyOf(request).workspace === "default-checkout"
      ? folder.path
      : undefined;
  }
  const kept =
    startOf(request.workflow) === undefined
      ? undefined
      : await machine.keptStart(source.id, request.identity, request.workflow);
  if (kept !== undefined) return localFolder(kept.workspace).path;
  return policyOf(request).workspace === "default-checkout"
    ? folder.path
    : undefined;
}

// A replacement-writer block: while a kept record for this project carries
// an unconfirmed stop, starting a replacement session for the same
// workspace is refused, naming the competing-writer risk, unless the
// request explicitly overrides it. A confirmed stop (or none) blocks
// nothing. This runs on the launch accept path only; continuations of
// kept attempts keep their existing admission.
export async function replacementWriterBlock(
  source: PublishedSource,
  request: AgentLaunchRequest,
  machine: LaunchMachine = machineLaunch,
): Promise<StopUnconfirmedFound | undefined> {
  if (request.overrideStopUnconfirmed === true) return undefined;
  const workspace = await replacementWorkspace(source, request, machine);
  if (workspace === undefined) return undefined;
  const records = await machine.attempts.keptRecords(source.id);
  const blocked = records.find((record) => {
    const recordWorkspace = recordedWorkspace(record);
    return (
      record.stopUnconfirmed !== undefined &&
      recordWorkspace !== undefined &&
      localFolder(recordWorkspace).path === workspace
    );
  });
  if (blocked?.stopUnconfirmed === undefined) return undefined;
  return {
    kind: "stop-unconfirmed",
    explanation: `A replacement session was not started for this workspace. ${blocked.stopUnconfirmed} Starting another session here risks a competing writer in the same workspace.`,
    workspace,
  };
}

// Admission, continuation, listing, settlement and an accepted run read kept
// attempts, launch records, creation evidence, the checkout, the kept start,
// and story notes from one machine.
// Each of those is today's module function. The attachment folder is this
// machine's dashboard directory, read on each access.
export type LaunchMachine = {
  attempts: LandingStores;
  readableRecordsByProject: typeof readableRecordsByProject;
  creationOf: typeof creationOf;
  checkout: typeof executionCheckout;
  keptStart: typeof keptStart;
  startStore?: StoryStartInputs["store"];
  removeLaunchedStart: typeof removeLaunchedStart;
  storyNotes: typeof storyNotes;
  readonly attachmentFolder: string;
};

export const machineLaunch: LaunchMachine = {
  attempts: machineLandingStores,
  readableRecordsByProject,
  creationOf,
  checkout: executionCheckout,
  keptStart,
  removeLaunchedStart,
  storyNotes,
  get attachmentFolder() {
    return machineDashboardDirectory();
  },
};

// The workspace a launch's session runs in: an unattached session's own
// choice, the execution checkout when it names none; a story start's policy, a
// kept start's own, whose kept start another host owns is refused; none for a
// story workflow with no start.
export async function startWorkspace(
  source: PublishedSource,
  request: AgentLaunchRequest,
  readKeptStart: typeof keptStart = keptStart,
): Promise<SessionPolicy["workspace"] | undefined> {
  if (request.workflow === "ad-hoc")
    return unattachedPolicyOf(request).workspace;
  if (startOf(request.workflow) === undefined) return undefined;
  const kept = await readKeptStart(
    source.id,
    request.identity,
    request.workflow,
  );
  requireStartHost(request.host, kept);
  return policyOf(kept ?? request).workspace;
}

// What a launch's start answers before the launch is accepted, with nothing
// run: a kept start another host owns is refused; changes in the default
// checkout the request did not confirm, or that changed since, are answered
// first; then the base CI start gate (`./baseCiStartGate.ts`), judged
// through the server's shared refresh.
export async function unconfirmedStart(
  source: PublishedSource,
  request: AgentLaunchRequest,
  folder: LocalFolder,
  refresh: ProjectRefresh,
  readKeptStart: typeof keptStart = keptStart,
): Promise<ExistingChangesFound | BaseCiFound | undefined> {
  if (
    (await startWorkspace(source, request, readKeptStart)) ===
    "default-checkout"
  ) {
    const found = await existingChanges(folder);
    if (found !== undefined && found.fingerprint !== request.existingChanges)
      return found;
  }
  return baseCiStartAnswer(source, request, folder, readKeptStart, refresh);
}

export async function preAcceptanceAnswer(
  source: PublishedSource,
  request: AgentLaunchRequest,
  refresh: ProjectRefresh,
  machine: LaunchMachine = machineLaunch,
): Promise<Unaccepted | undefined> {
  const folder = machine.checkout(source);
  if (!(await folderExists(folder))) {
    return {
      kind: "failed",
      reason: "folder-not-found",
      explanation: `The execution checkout ${folder.shown} was not found on this machine. Nothing was launched.`,
    };
  }
  const boundary = launchHost(request.host);
  const creation = creationProblem(
    boundary,
    boundary?.creationEvidence === undefined
      ? undefined
      : await machine.creationOf(recordedRequest(request, new Date())),
  );
  if (creation !== undefined)
    return {
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: creation,
    };
  // Hosted launches have no local workspace. Their execution gate judges
  // the same fresh pin as the story in pinCloudRequest.
  if (isCloudRequest(request)) return undefined;
  const records =
    (await machine.readableRecordsByProject())?.get(source.id) ?? [];
  return pendingInputRecord(records, request) === undefined
    ? unconfirmedStart(source, request, folder, refresh, machine.keptStart)
    : undefined;
}

// A continuation first protects the retained start still running on this server.
export function preContinuationAnswer(
  source: PublishedSource,
  id: string,
  request: AgentLaunchRequest,
  progress: StartProgress,
  refresh: ProjectRefresh,
  machine: LaunchMachine = machineLaunch,
): Promise<Unaccepted | undefined> {
  if (isCloudRequest(request))
    return Promise.resolve({
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: `Check ${cloudName(request.host)} for the original session. This dashboard cannot safely resubmit that request.`,
    });
  const session = request.workflow === "ad-hoc";
  const running = session
    ? runsSessionStart(id)
    : progress.for(request.workflow).running(source.id, request.identity);
  return running
    ? Promise.resolve(startStillRunning(session ? "session" : "story"))
    : preAcceptanceAnswer(source, request, refresh, machine);
}
