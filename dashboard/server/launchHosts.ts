// Common orchestration asks the delivered host boundary for native operations.
// An absent host or operation is unavailable; it never substitutes another host.
import type { HostOperations } from "../src/sessionCapabilities.ts";
import type { IPty } from "@lydell/node-pty";
import type {
  AgentLaunchRequest,
  HostSession,
  LaunchRecord,
  RecordedLaunchRequest,
} from "../src/agentLaunch.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LaunchRecording } from "./launchRecording.ts";
import type { CreationRecord } from "../src/launchCreation.ts";
import { codexHost } from "./codexHost.ts";
import { claudeHost } from "./claudeHost.ts";
import { cursorHost } from "./cursorHost.ts";
import type {
  EstablishedLaunch,
  HostLaunch,
  SessionObservation,
} from "./hostLaunch.ts";
import type { LocalFolder } from "./localFolder.ts";
import type { CloudSubmission } from "./cloudSubmission.ts";
import type { SubmissionFolder } from "./submissionCheckout.ts";
import type { FinalReportRead } from "../src/finalReportContract.ts";
import type { WorkspaceState } from "../src/launchRecord.ts";
import type { HostDescription, HostIdentity } from "../src/hostDescription.ts";

export type UnavailableWorkspace = Exclude<
  WorkspaceState,
  { kind: "available" }
>;
export type ScreenReadiness = (
  screen: string,
  cursorVisible: boolean,
) => boolean;

export type TerminalAttachment =
  | {
      readonly pty: IPty;
      readonly ready?: ScreenReadiness;
      // Re-observe native context after a failure before readiness, never infer it
      // from a process exit code.
      readonly startupFailure?: () => UnavailableWorkspace | undefined;
      // Set only by a host whose client must survive a closed socket. Shared
      // code keeps that one client and joins a later socket to it. Absent
      // means closing the socket hangs the client up.
      readonly keep?: true;
    }
  | { readonly workspaceUnavailable: UnavailableWorkspace };

import type { LaunchHostOptions } from "../src/launchHostOptions.ts";

// Runs `use` with typing into one attachment to this session: the newest one
// the developer has open, else a private one opened from `folder` for this
// call alone and hung up once `use` settles. Rejects with
// `TerminalAttachmentUnopened` when that private one cannot show the host’s
// ready prompt before `signal` ends the wait.
export type WithAttachment = <T>(
  session: HostSession,
  folder: LocalFolder,
  use: (type: (input: string) => void) => Promise<T>,
  signal: AbortSignal,
  ready: ScreenReadiness,
) => Promise<T>;

// Whether the developer marked the session done, or its own report did.
export type DoneIntent = "manual" | "reporting";

export type LaunchHost = {
  options?(signal: AbortSignal, cwd?: string): Promise<LaunchHostOptions>;
  readonly name: string;
  readonly description: HostDescription;
  // Presence requires durable creation evidence. Native advice and inspection
  // arguments belong to the host; unreadable evidence supplies no saved facts.
  creationEvidence?(record?: CreationRecord): {
    readonly unreadableAdvice: string;
    readonly inspectionArgs?: readonly string[];
  };
  installedSkillPath(
    project: LocalFolder,
    skill: string,
    ...segments: readonly string[]
  ): string;
  // An unavailable native prerequisite for an installed execution that can publish a Take.
  executionStartRefusal?(
    folder: LocalFolder,
    env: NodeJS.ProcessEnv,
  ): Promise<string | undefined>;
  launch(
    source: PublishedSource,
    request: RecordedLaunchRequest,
    folder: LocalFolder,
    signal: AbortSignal,
    established?: EstablishedLaunch,
    record?: LaunchRecording,
    // What a cloud request submits, from its own checkout in place of `folder`.
    submission?: CloudSubmission,
  ): Promise<HostLaunch>;
  // The one folder every cloud submission of this project uses, where the
  // host's client needs the same one each time; a new temporary one if absent.
  submissionFolder?(source: PublishedSource): SubmissionFolder;
  recover?(
    record: LaunchRecord,
    signal: AbortSignal,
    recording: LaunchRecording,
  ): Promise<HostLaunch>;
  // The sessions its own listing names that this story launch, started in
  // `startedIn` at or after `since`, could have started; undefined when the
  // listing could not be read. A recheck of an uncertain launch settles it
  // from them (`./launchVerification.ts`).
  launchedSessions?(
    source: PublishedSource,
    request: RecordedLaunchRequest,
    startedIn: LocalFolder,
    since: Date,
    folder: LocalFolder,
    signal: AbortSignal,
  ): Promise<readonly SessionObservation[] | undefined>;
  // Restore the vendor service for retained sessions without resuming work.
  prepareSavedSessions?(signal: AbortSignal): Promise<void>;
  close?(): void;
  sessions?: (
    records: readonly LaunchRecord[],
    folder: LocalFolder,
    signal: AbortSignal,
  ) => Promise<readonly SessionObservation[]>;
  readFinalReport?(
    session: HostSession,
    signal: AbortSignal,
  ): Promise<FinalReportRead>;
  attach?(
    session: HostSession,
    folder: LocalFolder,
    size: { readonly cols: number; readonly rows: number },
  ): TerminalAttachment;
  // Each host decides when it may rename; `stopped` abandons any wait.
  rename?(
    record: LaunchRecord,
    folder: LocalFolder,
    withAttachment: WithAttachment,
    intent: DoneIntent,
    stopped: AbortSignal,
  ): Promise<void>;
  stop?(
    session: HostSession,
    folder: LocalFolder,
    signal: AbortSignal,
  ): Promise<void>;
  // The same native stop as Mark as done's, where that mark stops the
  // session natively. A host may supply `stop` for the separate Stop
  // action without Done claiming it (Cursor until its acknowledgement
  // is delivered); Done learns that only from this fact.
  doneStop?(
    session: HostSession,
    folder: LocalFolder,
    signal: AbortSignal,
  ): Promise<void>;
  // Mark as done is only a local dashboard acknowledgement for this host:
  // it neither stops nor renames the native session. Absent means the
  // mark is not local-only (native Done operations, where supplied, run).
  readonly localDone?: true;
  // Removes an exited session's job from the host on Mark as done.
  remove?(
    session: HostSession,
    folder: LocalFolder,
    signal: AbortSignal,
  ): Promise<void>;
  // Runs only after this session's launch record has actually been
  // removed, so the host can retire session-local state that record alone
  // remembered (for Cursor, its configuration scope). Mark as done keeps
  // the record and never runs this. Absent means the host keeps nothing
  // of the kind.
  recordRemoved?(record: LaunchRecord): Promise<void>;
};

const hostRuntimes: Readonly<Record<HostIdentity, LaunchHost | undefined>> = {
  claude: claudeHost,
  codex: codexHost,
  cursor: cursorHost,
};

export function launchHost(
  host: AgentLaunchRequest["host"],
): LaunchHost | undefined {
  return hostRuntimes[host];
}

// The sessions read projects only the registered runtime's real operations.
// Known identities without a runtime remain unavailable in every presentation.
export function hostOperations(): HostOperations {
  return Object.fromEntries(
    Object.entries(hostRuntimes).map(([identity, boundary]) => [
      identity,
      {
        attach: boundary?.attach !== undefined,
        stop: boundary?.stop !== undefined,
        doneStop: boundary?.doneStop !== undefined,
        localDone: boundary?.localDone === true,
        launchedSessions: boundary?.launchedSessions !== undefined,
      },
    ]),
  );
}

export function installedSkillPath(
  host: AgentLaunchRequest["host"],
  project: LocalFolder,
  skill: string,
  ...segments: readonly string[]
): string {
  const boundary = launchHost(host);
  if (boundary === undefined) throw new Error("This host is not available.");
  return boundary.installedSkillPath(project, skill, ...segments);
}
