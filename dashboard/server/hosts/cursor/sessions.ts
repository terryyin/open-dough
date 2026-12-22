// The card's reading of recorded Cursor sessions. It reuses the runner read
// heldCursorSessionEvidence already performs. That read does not start the runner
// or an agent. A held client's screen is classified here, at the Cursor
// host boundary, into the shared normalized activities: a proved
// clarifying-question screen reads waiting, the follow-up prompt after a
// confirmed first instruction reads review unless belonging unfinished
// subagent transcripts or this conversation's fresh owned pending CI map it
// to working, a working screen (including the live stop hint) reads working,
// and a follow-up prompt before any confirmed instruction reads
// awaiting-instruction. A workspace-trust screen and any screen no rule
// proves keep the runner label as an unknown reading, which never alerts.
// When the runner is not running, or cannot be reached, every recorded
// Cursor session says so and shows no screen label. An unfinished session
// the runner does not hold says the agent is not running. A finished
// session the runner does not hold gets no observation, so the card keeps
// the host's unknown wording.
import { homedir } from "node:os";
import type { LaunchRecord, SessionState } from "../../../src/agentLaunch.ts";
import { cursorHeldLabel } from "../../../src/cursorHeldLabel.ts";
import { isCursorRunnerSession } from "../../../src/hostSession.ts";
import {
  agentNotRunningLabel,
  sessionUnfinished,
} from "../../../src/sessionRecovery.ts";
import { cursorRunnerSentence } from "../../../src/cursorRunnerSessions.ts";
import { sessionKey } from "../../../src/sessionReference.ts";
import type { SessionObservation } from "../../hostLaunch.ts";
import {
  heldCursorSessionEvidence,
  type HeldCursorSession,
} from "./heldSessions.ts";
import {
  cursorWaitingQuestion,
  showsCursorWaitingQuestion,
} from "./idleScreen.ts";
import { hasOwnedFreshPendingCi, mailboxRoot } from "./ownedPendingCi.ts";
import { hasUnfinishedBelongingSubagent } from "./unfinishedSubagents.ts";

export async function observeCursorSessions(
  records: readonly LaunchRecord[],
  readHeld = heldCursorSessionEvidence,
): Promise<readonly SessionObservation[]> {
  const home = homedir();
  const cursorRecords = records.filter((record) =>
    isCursorRunnerSession(record.session),
  );
  const held = await readHeld(home);
  if (held.runner !== "running") {
    const label = cursorRunnerSentence(held.runner);
    return cursorRecords.map((record) => labeledUnknown(record, label));
  }
  return cursorRecords.flatMap((record) => {
    const session = held.sessions.find(
      (item) => sessionKey(item.record.session) === sessionKey(record.session),
    );
    if (session !== undefined)
      return [observeHeldCursorSession(record, session, home)];
    if (!sessionUnfinished(record)) return [];
    return [labeledUnknown(record, agentNotRunningLabel)];
  });
}

// Classifies one held Cursor session into a shared activity. Tests supply a
// temporary home so belonging subagent transcripts can be staged under
// ~/.cursor/projects without a live runner, and a temporary mailbox storage
// root so owned CI coverage can be staged without the shared observer
// directory.
export function observeHeldCursorSession(
  record: LaunchRecord,
  held: HeldCursorSession,
  home = homedir(),
  mailboxStorage = mailboxRoot,
): SessionObservation {
  // A trust screen labels as waiting for an answer, but it is not the
  // session asking the developer a question.
  if (held.workspaceTrust === true) return labeledUnknown(record, held.label);
  if (held.label === cursorHeldLabel.working) {
    return available(record, "working");
  }
  if (held.label === cursorHeldLabel.followUp) {
    if (record.firstInput?.state !== "confirmed") {
      return available(record, "awaiting-instruction");
    }
    const workspace = isCursorRunnerSession(record.session)
      ? record.session.continuation.workspace
      : undefined;
    if (workspace !== undefined) {
      const sessionId = record.session.sessionId;
      if (hasUnfinishedBelongingSubagent(home, workspace, sessionId)) {
        return available(record, "working");
      }
      if (hasOwnedFreshPendingCi(mailboxStorage, workspace, sessionId)) {
        return available(record, "working");
      }
    }
    return available(record, "review");
  }
  const screen = held.screen;
  if (screen !== undefined && showsCursorWaitingQuestion(screen)) {
    return available(record, "waiting", cursorWaitingQuestion(screen));
  }
  return labeledUnknown(record, held.label);
}

function available(
  record: LaunchRecord,
  activity: Extract<SessionState, { kind: "available" }>["activity"],
  waitingFor?: string,
): SessionObservation {
  return {
    session: record.session,
    sessionState: {
      kind: "available",
      availability: "loaded",
      activity,
      ...(waitingFor === undefined ? {} : { waitingFor }),
    },
  };
}

// Words shown as written. They are not a shared activity, so the reading
// stays unknown and carries the words themselves.
function labeledUnknown(
  record: LaunchRecord,
  label: string,
): SessionObservation {
  return {
    session: record.session,
    sessionState: { kind: "unknown", label },
  };
}
