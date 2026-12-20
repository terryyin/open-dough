// The page's machine-side reads for launch ownership (`./agentLaunches.ts`):
// sessions since a held revision, agent acceptance, and actions which update
// the page's records. The authenticated
// implementation binds the local launch boundary; cases supply typed replies
// through `PageReads.machine`.

import {
  requestAgentAcceptance,
  type AcceptanceAnswer,
} from "./agentLaunchClient.ts";
import { awaitAttemptChange } from "./attemptChangeWaits.ts";
import type { AgentLaunchRequest } from "./agentLaunch.ts";
import {
  readMachineSessionsSince,
  readRetainedAttempt,
  readRetainedSession,
  type MachineSessionsReadOptions,
} from "./machineSessionsReads.ts";
import type { MachineSessionsRead } from "./machineSessionsRevision.ts";
import {
  requestDeleteRecord,
  requestMarkDone,
  requestMarkRead,
} from "./sessionRecordRequests.ts";

export type MachineReadSource = {
  // Whether reads name the Done history the page's views need; otherwise
  // every read asks for, and is answered with, every session.
  readonly namesHistory?: boolean;
  readonly readSessionsSince: (
    held: string | undefined,
    signal?: AbortSignal,
    options?: MachineSessionsReadOptions,
  ) => Promise<MachineSessionsRead | undefined>;
  readonly requestAcceptance: (
    request: AgentLaunchRequest,
    attachTerminal?: boolean,
  ) => Promise<AcceptanceAnswer>;
  readonly readRetainedSession: typeof readRetainedSession;
  readonly readRetainedAttempt: typeof readRetainedAttempt;
  readonly waitForAttemptChange: typeof awaitAttemptChange;
  readonly deleteRecord: typeof requestDeleteRecord;
  readonly markDone: typeof requestMarkDone;
  readonly markRead: typeof requestMarkRead;
};

export const authenticatedMachineReads: MachineReadSource = {
  readSessionsSince: readMachineSessionsSince,
  requestAcceptance: requestAgentAcceptance,
  readRetainedSession,
  readRetainedAttempt,
  waitForAttemptChange: awaitAttemptChange,
  deleteRecord: requestDeleteRecord,
  markDone: requestMarkDone,
  markRead: requestMarkRead,
};
