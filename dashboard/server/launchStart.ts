// Run deterministic startup before native launch. Check the existing checkout
// and applicable origin CI before accepting a new start.
import {
  policyOf,
  unattachedPolicyOf,
  type AgentLaunchRequest,
  type EstablishedSession,
  type ExistingChangesFound,
  type LaunchRecord,
  type LaunchResult,
  type PublicationReceipt,
  type SessionPolicy,
} from "../src/agentLaunch.ts";
import type { BaseCiFound } from "../src/baseCiConfirmation.ts";
import type { AdmittedClaimCheckout } from "../src/launchLanding.ts";
import { existingChanges } from "./executionCheckoutChanges.ts";
import { baseCiFound, judgeBranchCi } from "./baseCiJudgment.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { EstablishedLaunch, UnattachedEstablished } from "./hostLaunch.ts";
import type { LocalFolder } from "./localFolder.ts";
import {
  establishedFacts,
  requireStartHost,
  type Established,
} from "./startLaunch.ts";
import type { StartProgress } from "./startProgress.ts";
import {
  startOf,
  type StartWorkflow,
  type StoryStartInputs,
} from "./startWorkflows.ts";
import { keptStart } from "./startStore.ts";
import { launchStartContext } from "./launchRecord.ts";
import { unattachedStarted } from "./unattachedStart.ts";

// The established start a launch's session is handed, if its start made one.
export function establishedLaunch(
  start: Exclude<Started, { kind: "stopped" }>,
): EstablishedLaunch | undefined {
  return start.kind === "none" ? undefined : start;
}

const defaultStartWaitMs = 120_000;

// How long a start may run before a slow-start warning is noted; elapsed
// time never aborts the script or settles its attempt. Tests may shorten it.
export function startTimeoutMs(): number {
  const configured = Number(process.env["DOUGH_START_TIMEOUT_MS"]);
  return Number.isFinite(configured) && configured > 0
    ? configured
    : defaultStartWaitMs;
}

// How a launch's start ended: there was none to run, it established the
// workspace a story's session opens in (`established`) or an unattached
// session's place (`session`), or the launch stops with this answer and the
// publication it knows of, if any.
export type Started =
  | { readonly kind: "none" }
  | ({
      readonly kind: "established";
      readonly workflow: StartWorkflow;
      // The policy the start ran with, a kept start's own.
      readonly policy: SessionPolicy;
    } & EstablishedLaunch<Established>)
  | ({
      readonly kind: "session";
      readonly storyTitle?: string;
      readonly publication: PublicationReceipt;
      readonly admission?: AdmittedClaimCheckout;
      readonly nativeCheckout?: EstablishedSession;
    } & EstablishedLaunch<UnattachedEstablished>)
  | {
      readonly kind: "stopped";
      readonly result: LaunchResult;
      readonly publication?: PublicationReceipt;
    };

function startFailed(
  explanation: string,
  publishedNothing: boolean,
  reason: "start-refused" | "already-starting" = "start-refused",
): Started {
  return {
    kind: "stopped",
    result: { kind: "failed", reason, explanation },
    ...(publishedNothing ? { publication: { kind: "none" } } : {}),
  };
}

// The workspace a launch's session runs in: an unattached session's own
// choice, the execution checkout when it names none; a story start's policy, a
// kept start's own, whose kept start another host owns is refused; none for a
// story workflow with no start.
async function startWorkspace(
  source: PublishedSource,
  request: AgentLaunchRequest,
): Promise<SessionPolicy["workspace"] | undefined> {
  if (request.workflow === "ad-hoc")
    return unattachedPolicyOf(request).workspace;
  if (startOf(request.workflow) === undefined) return undefined;
  const kept = await keptStart(source.id, request.identity, request.workflow);
  requireStartHost(request.host, kept);
  return policyOf(kept ?? request).workspace;
}

// What a launch's start answers before the launch is accepted, with nothing
// run: a kept start another host owns is refused; changes in the default
// checkout the request did not confirm, or that changed since, are answered
// first; then a new execution start whose origin-target CI is not a pass is
// answered for the developer to confirm. Kept or established starts are not
// asked about the base.
export async function unconfirmedStart(
  source: PublishedSource,
  request: AgentLaunchRequest,
  folder: LocalFolder,
): Promise<ExistingChangesFound | BaseCiFound | undefined> {
  if ((await startWorkspace(source, request)) === "default-checkout") {
    const found = await existingChanges(folder);
    if (found !== undefined && found.fingerprint !== request.existingChanges)
      return found;
  }
  if (request.workflow !== "execution") return undefined;
  if (
    (await keptStart(source.id, request.identity, request.workflow)) !==
    undefined
  )
    return undefined;
  const judgment = await judgeBranchCi(source, folder, source.ref);
  if (judgment.state === "pass") return undefined;
  const confirmed = request.baseCi;
  if (
    confirmed !== undefined &&
    confirmed.revision === judgment.revision &&
    confirmed.state === judgment.state
  )
    return undefined;
  return baseCiFound(source.ref, judgment);
}

// The start a launch's workflow runs before its session. Past the warning
// threshold the attempt keeps following the script through its result.
export async function started(
  source: PublishedSource,
  request: AgentLaunchRequest,
  folder: LocalFolder,
  progress: StartProgress,
  inputs: StoryStartInputs,
  attemptId: string,
  noteSlow: (slowSince: string) => Promise<void> = async () => {},
  noteWorker: (pid: number) => Promise<void> = async () => {},
  began = new Date(),
): Promise<Started> {
  if (request.workflow === "ad-hoc") {
    return unattachedStarted(source, request, folder, attemptId, began, {
      command: inputs.command,
      noteWorker,
    });
  }
  const workflow = startOf(request.workflow);
  if (workflow === undefined) {
    return { kind: "none" };
  }
  const scoped = progress.for(request.workflow);
  const planned = await workflow.begin(source, request, folder, scoped, {
    store: inputs.store(workflow.workflow),
    env: inputs.env,
    command: inputs.command,
    noteWorker,
  });
  if (planned.kind === "not-applicable") {
    return { kind: "none" };
  }
  // Refused before its command ran: nothing was published.
  if (planned.kind === "refused") {
    return startFailed(planned.explanation, true, planned.reason);
  }
  const place = {
    workspace: planned.workspace.shown,
    branch: planned.branch,
    policy: planned.policy,
  };
  let slowNoted: Promise<void> | undefined;
  const timer = setTimeout(() => {
    slowNoted = noteSlow(new Date().toISOString());
  }, inputs.warningMs ?? defaultStartWaitMs);
  const attempt = await planned.attempt.finally(async () => {
    clearTimeout(timer);
    // Finish the warning write before a publication receipt or outcome can
    // follow it, so a slow note never overwrites later evidence.
    await slowNoted;
  });
  if (attempt.kind === "refused") {
    return startFailed(attempt.explanation, attempt.publishedNothing === true);
  }
  const established: Established =
    "start" in attempt
      ? { start: attempt.start }
      : { preparation: attempt.preparation };
  const context = launchStartContext(folder, {
    workspace: planned.workspace.path,
    policy: planned.policy,
    ...established,
  });
  try {
    return {
      kind: "established",
      workflow,
      policy: context.policy,
      handoff: {
        established,
        formatted: await workflow.format(folder, established, request.host),
      },
      workspace: context.workspace,
    };
  } catch {
    scoped.clear(source.id, request.identity);
    return startFailed(workflow.formatFailed(place), false);
  }
}

// What an attempt's start says of publication: an established claim or
// announcement is published, at the revision the start reported when it
// reported one; a one-shot start, a launch with no start, or a start refused
// knowing it published nothing publishes nothing; a start that stopped
// otherwise may or may not have published. A
// conversation resumed from its kept record carries the start it was launched
// with.
export function publicationOf(
  start: Started,
  pending: LaunchRecord | undefined,
): PublicationReceipt {
  if ("publication" in start) return start.publication;
  const established =
    pending !== undefined
      ? (pending.start ?? pending.preparation)
      : start.kind === "established"
        ? establishedFacts(start.handoff.established)
        : undefined;
  if (established !== undefined) {
    if ("tracking" in established) return { kind: "none" };
    return established.publishedSha === undefined
      ? { kind: "published" }
      : { kind: "published", revision: established.publishedSha };
  }
  return start.kind === "stopped" ? { kind: "unknown" } : { kind: "none" };
}
