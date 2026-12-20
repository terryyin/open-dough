import {
  completionLabel,
  reportUnread,
  returnedToBacklogLabel,
} from "./completionReport.ts";
// How a recorded launch's session reads on the page (`./agentLaunch.ts`):
// the one reading of normalized native activity, with any completion report
// not yet marked read or done apart from it, shared by every session entry
// (`./SessionEntry.tsx`) wherever it is listed, and by the counts that say how
// many sessions need attention, work or hold unread reports
// (`./sessionCounts.ts`).

import type { LaunchWithState } from "./agentLaunch.ts";
import { completionOf } from "./sessionListing.ts";
import { cursorHeldLabel } from "./cursorHeldLabel.ts";
import { nativeSessionShown } from "./nativeSessionShown.ts";
import { marksLocalDone, type HostOperations } from "./sessionCapabilities.ts";

// What a session entry says of its session, and whether the developer is
// needed there: the same semantic observation for every entry and card.
// Native waiting, review, failure and interruption need attention; working
// and awaiting a first instruction do not. A completion report neither marked
// read nor marked done is the unread report, its completion label: it leaves
// the native reading as it is without a report, as a read report does. A
// reported session marked done reads Done, or Returned to backlog when its
// closure kept that outcome for this report. Codex Done reads from its saved
// record. For other hosts, reported Done can include a native Working note
// and unreported Done retains native Working precedence. Availability and
// unknown observations never infer activity. An unknown observation may
// carry its own words, and those words are the reading.
// A completed refinement with a confirmed missing preparation workspace uses
// its completion label instead, even after Mark as read, unless still working.
export type SessionShown = {
  readonly label: string;
  readonly note?: string;
  readonly needsAttention: boolean;
  readonly tone: SessionTone;
  readonly unreadReport?: string;
};

export type ReadableSession = Pick<LaunchWithState, "sessionState" | "doneAt"> &
  Partial<
    Pick<
      LaunchWithState,
      | "session"
      | "completion"
      | "completionListing"
      | "reportRead"
      | "request"
      | "preparation"
      | "workspaceState"
      | "returnedToBacklog"
    >
  >;

export const sessionDoneMeaning =
  "Mark as done acknowledges this session; it does not complete the story.";

// Native Working or Cursor held "working"; unfinishedIntention and workingCount
// share this. workingCount also requires the session is not marked done.
export function readsWorking(session: ReadableSession): boolean {
  const { sessionState } = session;
  return (
    (sessionState.kind === "available" &&
      sessionState.activity === "working") ||
    (sessionState.kind === "unknown" &&
      sessionState.label === cursorHeldLabel.working)
  );
}

// A completed refinement can leave its native process waiting after retiring
// its preparation workspace. Only these explicit facts establish completion;
// actual working activity remains visible.
function completedRetiredRefinement(session: ReadableSession): boolean {
  return (
    session.request?.workflow === "refinement" &&
    session.preparation !== undefined &&
    session.workspaceState?.kind === "missing" &&
    completionOf(session)?.outcome === "completed" &&
    !readsWorking(session)
  );
}

// Which of the reading's kinds a session is, for an entry that marks its
// kind apart from the others: needing input, ready for review, failed or
// stopped, working, done, or not settled (unknown, unavailable, or an activity this
// reading does not know).
export type SessionTone =
  "needs-input" | "ready" | "halted" | "working" | "done" | "unsettled";

export function sessionShown(shown: ReadableSession): SessionShown {
  const { sessionState, doneAt, completion, returnedToBacklog } = shown;
  const codex = shown.session?.host === "codex";
  const reported = completionOf(shown);
  if (doneAt !== undefined && (codex || reported !== undefined)) {
    return {
      label:
        reported !== undefined && returnedToBacklog === reported.receipt
          ? returnedToBacklogLabel
          : "Done",
      needsAttention: false,
      tone: "done",
      ...(!codex &&
      sessionState.kind === "available" &&
      sessionState.activity === "working"
        ? { note: "Native session is still working" }
        : {}),
    };
  }
  if (completion === undefined) return nativeSessionShown(shown);
  const reading: SessionShown = completedRetiredRefinement(shown)
    ? {
        label: completionLabel(completion),
        note: sessionDoneMeaning,
        needsAttention: completion.message !== "",
        tone: completion.message === "" ? "done" : "ready",
      }
    : nativeSessionShown(shown);
  if (!reportUnread(shown)) return reading;
  return { ...reading, unreadReport: completionLabel(completion) };
}

// What Mark as done says first about a session whose intended work is not
// known to be complete, by the same reading and report its entry shows, or
// nothing when it is complete: its latest report is `completed`, with or
// without an attention message, and it reads neither working nor waiting for
// input, or its preparation workspace is confirmed missing and it is not
// working. Cursor's held-screen words for those two count as them. Otherwise
// one statement names the most pressing situation: still working, waiting for
// input, reported unfinished, or not reported complete, with its reading.
export function unfinishedIntention(
  session: ReadableSession,
  operations?: HostOperations,
): string | undefined {
  const { sessionState } = session;
  const completion = completionOf(session);
  const held = sessionState.kind === "unknown" ? sessionState.label : undefined;
  const activity =
    sessionState.kind === "available" ? sessionState.activity : undefined;
  if (readsWorking(session)) {
    // Where the host boundary says Done is a local acknowledgement only,
    // marking done does not ask the session to stop.
    if (
      operations !== undefined &&
      session.session !== undefined &&
      marksLocalDone(operations, session.session.host)
    )
      return "This session is still working. Marking it done only acknowledges it in this dashboard; it does not stop the session.";
    return "This session is still working. Marking it done asks it to stop.";
  }
  if (completedRetiredRefinement(session)) return undefined;
  if (activity === "waiting" || held === cursorHeldLabel.waiting)
    return "This session is waiting for your input.";
  if (completion?.outcome === "unfinished")
    return "This session reported unfinished work.";
  if (completion?.outcome === "completed") return undefined;
  return `This session has not reported its work complete. It reads ${nativeSessionShown(session).label}.`;
}

// The words an unread report shows by, wherever it shows or alerts.
export function unreadReportWording(unreadReport: string): string {
  return `Unread report: ${unreadReport}`;
}

// The unread report that tells the developer when it arrives, in its own
// words, apart from the native reading: nothing once marked read or done.
export function alertUnreadReport(
  session: ReadableSession,
): string | undefined {
  const { unreadReport } = sessionShown(session);
  return unreadReport === undefined
    ? undefined
    : unreadReportWording(unreadReport);
}

// The native reading that tells the developer, when a session enters it,
// whatever its unread report: the label of every reading other than Working,
// for a session not marked done, else nothing. Unlike `needsAttention`, it
// includes an unavailable or explicitly unrecognized state, but not an
// incomplete activity read or an unknown observation: unreadable evidence says
// nothing about the session.
export function alertReading(session: ReadableSession): string | undefined {
  if (session.doneAt !== undefined) return undefined;
  if (
    session.sessionState.kind === "unknown" ||
    session.sessionState.kind === "not-observed"
  )
    return undefined;
  const { label } = sessionShown(session);
  return session.sessionState.kind === "available" &&
    (session.sessionState.activity === "working" ||
      session.sessionState.activity === "awaiting-instruction" ||
      (session.sessionState.activity === "unknown" &&
        session.sessionState.unknownReason !== "unrecognized"))
    ? undefined
    : label;
}
