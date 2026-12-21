// Native operation availability is supplied by the local boundary, never inferred
// from a host name. The browser receives facts only, not native implementations.
import {
  isClaudeCloudSession,
  isCloudSession,
  opensInTerminal,
  type HostSession,
} from "./hostSession.ts";
import { cloudName } from "./cloudStory.ts";
import { completionOf } from "./sessionListing.ts";
import type { LaunchWithState } from "./launchRecord.ts";
import { z } from "zod";
import {
  sessionHostSchema,
  type SessionReference,
} from "./sessionReference.ts";
import { hostDescription } from "./hostDescription.ts";
export { launchHosts } from "./hostDescription.ts";
export function hostName(host: SessionReference["host"]): string {
  return hostDescription(host).name;
}
export function sessionHostName(session: HostSession): string {
  return isCloudSession(session)
    ? cloudName(session.host)
    : hostName(session.host);
}
export const hostOperationsSchema = z.partialRecord(
  sessionHostSchema,
  z.object({
    attach: z.boolean(),
    stop: z.boolean(),
    doneStop: z.boolean(),
    localDone: z.boolean(),
    launchedSessions: z.boolean(),
  }),
);
export type HostOperations = z.infer<typeof hostOperationsSchema>;

export function embeddedTerminal(
  operations: HostOperations,
  session: HostSession,
): boolean {
  return opensInTerminal(session) && operations[session.host]?.attach === true;
}
export function marksDone(
  operations: HostOperations,
  host: SessionReference["host"],
): boolean {
  return operations[host]?.doneStop === true;
}
// Whether the entry offers a Stop separate from Mark as done: the host
// boundary supplies a stop operation, and its Mark as done does not
// already stop the session (`doneStop`). Where Mark as done already
// stops, a separate Stop would duplicate it, so none is offered.
export function offersSeparateStop(
  operations: HostOperations,
  host: SessionReference["host"],
): boolean {
  return operations[host]?.stop === true && !marksDone(operations, host);
}
// Whether Mark as done is only a local dashboard acknowledgement for this
// session: no native stop, rename, or removal follows the mark. So it is for
// every session of a host whose Done is local, and for one hosted on
// claude.ai, which nothing here controls.
export function marksLocalDone(
  operations: HostOperations,
  session: HostSession,
): boolean {
  return (
    isClaudeCloudSession(session) ||
    operations[session.host]?.localDone === true
  );
}
// A reported session is marked done locally where its host has no native stop.
// Of the cloud sessions, only one hosted on claude.ai is marked, locally.
export function marksRecordDone(
  operations: HostOperations,
  record: Pick<LaunchWithState, "session" | "completion" | "completionListing">,
): boolean {
  if (isCloudSession(record.session))
    return isClaudeCloudSession(record.session);
  return (
    completionOf(record) !== undefined ||
    marksDone(operations, record.session.host) ||
    marksLocalDone(operations, record.session)
  );
}
// Whether Mark as done is offered for this record on its entry: it can be
// marked (above) and is not already done, except retrying a done mark whose
// native side left a problem behind. It does not govern the terminal,
// which offers the mark whenever the record can be marked, including a done
// record reopened there; the final report offers its mark only
// before any done mark, so it keeps the plainer gate above.
export function offersMarkDone(
  operations: HostOperations,
  record: Pick<
    LaunchWithState,
    "session" | "completion" | "completionListing" | "doneAt" | "doneProblem"
  >,
): boolean {
  return (
    marksRecordDone(operations, record) &&
    (record.doneAt === undefined || record.doneProblem !== undefined)
  );
}
export function shellCommand(args: readonly string[]): string {
  return args.map((part) => `'${part.replaceAll("'", "'\\''")}'`).join(" ");
}
