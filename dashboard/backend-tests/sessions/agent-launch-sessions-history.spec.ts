// Listing revisions describe only visible facts. Retained detail and
// resolved attempts must not be serialized during overview preparation.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type {
  AttemptObservation,
  LaunchRecord,
  LaunchWithState,
} from "../../src/agentLaunch.ts";
import { noHistory } from "../../src/sessionHistory.ts";
import { SessionsAnswerFragments } from "../../server/machineSessionsFragments.ts";
import {
  type AnsweredEntry,
  readOverview,
  withoutRetainedDetail,
} from "../../test-support/support/retainedDetail.ts";

const now = "2026-11-25T09:00:00.000Z";

const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${String(n)}`;
const unknown = makeMe.aSessionState.unknown().please();
const working = makeMe.aSessionState.loaded("working").please();

function observed(sessionId: string, reference: string): LaunchWithState {
  const record = makeMe.aLaunchRecord
    .executing({ identity: `SEED-052#${sessionId}`, title: sessionId })
    .inClaudeSession({ sessionId })
    .reportingThrough({
      origin: "http://127.0.0.1:5173/",
      reference,
      command: "node report.mjs",
    })
    .launchedAt(now)
    .withFirstInput({ state: "confirmed", instruction: `Execute ${sessionId}` })
    .please();
  return makeMe.anObservedLaunch.of(record).withSessionState(unknown).please();
}

const open = observed("open", uuid(1));
const done: LaunchWithState = { ...observed("done", uuid(2)), doneAt: now };

const ids = { doneStart: uuid(3), openStart: uuid(4), unsettled: uuid(5) };
const attempt = (record: LaunchRecord, id: string) =>
  makeMe.anAcceptedAttempt.withId(id).requesting(record.request);
const started = (record: LaunchRecord, id: string) =>
  attempt(record, id)
    .launched({ host: "claude", sessionId: record.session.sessionId })
    .settledAt(now);
const asObserved = (kept: ReturnType<ReturnType<typeof attempt>["please"]>) =>
  makeMe.anAttemptObservation.of(kept).owned(false).running(false).please();
// The done session's start shares its story with a copy that never settled,
// so both still need attention; a page reconciled the open session's start.
const attempts: readonly AttemptObservation[] = [
  started(done, ids.doneStart).please(),
  started(open, ids.openStart).reconciledAt(now).please(),
  attempt(done, ids.unsettled).please(),
].map(asObserved);

const sessionIds = (records: readonly { session: { sessionId: string } }[]) =>
  records.map(({ session }) => session.sessionId);
const attemptIds = (answered: readonly AttemptObservation[]) =>
  answered.map(({ id }) => id).toSorted();

test("the overview lists the Done session compactly", () => {
  const overview = readOverview([done, open], attempts);
  expect(sessionIds(overview.records)).toEqual(["done", "open"]);
  expect(overview.records[0]).toEqual(
    withoutRetainedDetail(structuredClone(done) as unknown as AnsweredEntry),
  );
  expect(overview.records[1]).toEqual(open);
});

test("the overview carries only attempts still needing attention", () => {
  const overview = readOverview([done, open], attempts);
  expect(attemptIds(overview.attempts)).toEqual(
    [ids.doneStart, ids.unsettled].toSorted(),
  );
});

test("preparing an overview never serializes omitted detail or reconciled attempts", () => {
  const answer = makeMe.aMachineAnswer
    .observing(done, open)
    .answeringAttempts(...attempts)
    .please();
  const omitted = [
    answer.records[0]?.request.reporting,
    answer.attempts.find(({ id }) => id === ids.openStart),
  ];
  for (const value of omitted) {
    if (value === undefined) throw new Error("Missing retained evidence");
    Object.defineProperty(value, "toJSON", {
      value: () => {
        throw new Error("Encoded retained evidence");
      },
      configurable: true,
    });
  }
  const overview = new SessionsAnswerFragments().overview(answer);
  expect(JSON.parse(overview.serialized(noHistory))).toMatchObject({
    attempts: [{ id: ids.doneStart }, { id: ids.unsettled }],
  });
});

test("an open session's change moves the overview revision", () => {
  const fragments = new SessionsAnswerFragments();
  const before = readOverview([done, open], attempts, fragments);
  const after = readOverview(
    [done, { ...open, sessionState: working }],
    attempts,
    fragments,
  );
  expect(after.revision).not.toBe(before.revision);
});

test("a session marked Done changes its listing and overview revision", () => {
  const fragments = new SessionsAnswerFragments();
  const before = readOverview([done, open], attempts, fragments);
  const after = readOverview(
    [done, { ...open, doneAt: now }],
    attempts,
    fragments,
  );
  expect(after.revision).not.toBe(before.revision);
  expect(after.records).toContainEqual(
    expect.objectContaining({ session: open.session, doneAt: now }),
  );
});
