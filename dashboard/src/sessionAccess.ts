// One access decision for cards, Recently done and the Sessions sidebar.
import { isCloudSession } from "./hostSession.ts";
import {
  attachOpens,
  type LaunchRecord,
  type LaunchWithState,
} from "./agentLaunch.ts";
import {
  embeddedTerminal,
  type HostOperations,
} from "./sessionCapabilities.ts";

export const workspaceMissing =
  "The saved workspace is missing. Terminal continuation is unavailable here.";
export const workspaceUnknown =
  "The saved workspace availability could not be established. Terminal continuation is unconfirmed.";
// Panel-only claim from retained landing plus readable published closure.
export const productClosureEvidencePresent =
  "Product closure evidence is present.";

export function workspaceLimitation(
  record: LaunchRecord & Pick<LaunchWithState, "workspaceState">,
): string | undefined {
  if (isCloudSession(record.session)) return undefined;
  return record.workspaceState?.kind === "missing"
    ? workspaceMissing
    : record.workspaceState?.kind === "unknown"
      ? workspaceUnknown
      : undefined;
}
// What the Side panel can show of a session.
export type SidePanelAccess = "terminal" | "final-report";

// How the developer gets back to a session: in the Side panel, or at the saved
// address of one its host shows only on the web.
export type SessionAccess =
  | { readonly kind: "terminal" }
  | { readonly kind: "final-report" }
  | { readonly kind: "web"; readonly url: string };
// The access that continues the session's own conversation.
type Reopening = Exclude<SessionAccess, { readonly kind: "final-report" }>;

export function sessionAccess(
  record: LaunchWithState,
  operations: HostOperations,
): SessionAccess | undefined {
  if ("url" in record.session) return { kind: "web", url: record.session.url };
  if (!isCloudSession(record.session)) {
    if (
      record.workspaceState !== undefined &&
      record.workspaceState.kind !== "available"
    )
      return { kind: "final-report" };
    if (!attachOpens(record.sessionState)) return undefined;
  }
  return embeddedTerminal(operations, record.session)
    ? { kind: "terminal" }
    : undefined;
}

function reopening(
  record: LaunchWithState,
  operations: HostOperations,
): Reopening | undefined {
  const access = sessionAccess(record, operations);
  return access?.kind === "final-report" ? undefined : access;
}

// Whether an entry in Recently done offers Follow up: no session it holds
// reopens, whatever the reason (its conversation confirmed unavailable, its
// workspace missing or unconfirmed, or its host without an embedded
// terminal), so continuing the earlier conversation is not possible.
export function offersFollowUp(
  sessions: readonly LaunchWithState[],
  operations: HostOperations,
): boolean {
  return sessions.every(
    (record) => reopening(record, operations) === undefined,
  );
}

// The session a story's current-session control reopens, and how: the newest
// of its card's open sessions (`storyCardSessionsOf`, oldest first) that
// reopens in a terminal here or on the web. A later unavailable or report-only
// session does not displace it.
export function currentSessionOf(
  sessions: readonly LaunchWithState[],
  operations: HostOperations,
):
  { readonly record: LaunchWithState; readonly access: Reopening } | undefined {
  return sessions
    .flatMap((record) => {
      const access = reopening(record, operations);
      return access === undefined ? [] : [{ record, access }];
    })
    .at(-1);
}
