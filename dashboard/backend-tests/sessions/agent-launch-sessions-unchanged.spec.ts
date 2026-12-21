// A viewer naming the revision of the sessions answer it holds is answered
// only that it is unchanged while that answer still stands, and in full
// otherwise (../../server/machineSessionObservation.ts), read through the
// shared reader contract (../../src/machineSessionsRevision.ts).
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { machineSessionsReadSchema } from "../../src/machineSessionsRevision.ts";
import { noHistory } from "../../src/sessionHistory.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { observedSession } from "../../test-support/support/retainedDetail.ts";

const now = "2026-11-25T09:00:00.000Z";
// Every case's viewer is shown both sessions, once Done.
const history = { ...noHistory, latest: 2 };
const staying = new AbortController().signal;

// One server's shared observation of `records`, whose observed inputs move
// with each update, as a written machine document moves its revision.
function machine(...initial: LaunchWithState[]) {
  let records = initial;
  let inputs = 0;
  const observation = new MachineSessionObservation(
    () => Promise.resolve(makeMe.aMachineAnswer.observing(...records).please()),
    () => Promise.resolve([inputs]),
    { waitMs: 30_000, reuseMs: 1_000 },
  );
  return {
    update(...updated: LaunchWithState[]) {
      records = updated;
      inputs += 1;
    },
    async ask(held?: string) {
      const { serialized } = await observation.answerFor(
        { audience: "overview", history, held, fresh: false },
        staying,
      );
      return machineSessionsReadSchema.parse(JSON.parse(serialized));
    },
  };
}

const done: LaunchWithState = { ...observedSession("done", now), doneAt: now };
const open = observedSession("open", now);

async function revisionOf(sessions: ReturnType<typeof machine>) {
  const answer = await sessions.ask();
  if ("unchanged" in answer) throw new Error("Expected a full answer");
  expect(answer.revision).toMatch(/^[0-9a-f]{64}$/);
  return answer.revision as string;
}

test("a viewer holding the current overview revision is answered unchanged", async () => {
  const sessions = machine(done, open);
  const held = await revisionOf(sessions);
  for (let ask = 0; ask < 2; ask += 1)
    expect(await sessions.ask(held)).toEqual({
      revision: held,
      unchanged: true,
    });
});

test("a viewer of the overview holding a stale revision is answered in full", async () => {
  const sessions = machine(done, open);
  const full = await sessions.ask();
  expect(await sessions.ask("an-older-revision")).toEqual(full);
});

test("once an observed record changes, the held overview revision is answered in full under a new revision", async () => {
  const sessions = machine(done, open);
  const held = await revisionOf(sessions);
  sessions.update(done, { ...open, doneAt: now });
  const changed = await sessions.ask(held);
  if ("unchanged" in changed) throw new Error("Expected a full answer");
  expect(changed.revision).not.toBe(held);
  expect(changed.records.map(({ doneAt }) => doneAt)).toEqual([now, now]);
});
