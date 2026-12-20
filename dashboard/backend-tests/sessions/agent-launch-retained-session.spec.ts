import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { agentLaunchEndpoint } from "../../src/agentLaunch.ts";
import { retainedSessionReadSchema } from "../../src/machineSessionsRevision.ts";
import {
  MachineSessionObservation,
  observedMachineRecords,
} from "../../server/machineSessionObservation.ts";
import { sessionsRequest } from "../../server/sessionsAdmission.ts";

const url = (query: string) =>
  new URL(`http://127.0.0.1${agentLaunchEndpoint}?${query}`);

async function answer(observation: MachineSessionObservation, query: string) {
  const read = sessionsRequest(url(query), {});
  const { serialized } = await observation.answerFor(
    read,
    new AbortController().signal,
  );
  return JSON.parse(serialized) as unknown;
}

test("one retained session is read by exact host and opaque ID from the shared observation", async () => {
  const sessionId = "thread & work";
  const first = makeMe.aLaunchRecord
    .adHoc({ title: "Inspected session" })
    .inClaudeSession({ sessionId })
    .reportingThrough({
      origin: "https://example.com",
      command: "node report.mjs",
    })
    .completedWith({ message: "Check the latest instructions" })
    .markedDoneAt("2026-11-25T09:00:00Z")
    .please();
  const otherHost = makeMe.aLaunchRecord
    .adHoc({ title: "Same ID, different host" })
    .inCodexSession({ sessionId })
    .markedDoneAt("2026-11-25T09:00:00Z")
    .please();
  const open = makeMe.aLaunchRecord
    .adHoc({ title: "Open session" })
    .inClaudeSession({ sessionId: "open" })
    .please();
  const record = makeMe.anObservedLaunch
    .of(first)
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();
  const attempt = makeMe.anAttemptObservation
    .of(makeMe.anAcceptedAttempt.adHoc().please())
    .owned(false)
    .running(false)
    .please();
  let version = 0;
  const read = vi.fn(() =>
    Promise.resolve(
      makeMe.aMachineAnswer
        .observingDone(otherHost)
        .observingOpen(open)
        .observing(...(version === 0 ? [record] : []))
        .answeringAttempts(attempt)
        .please(),
    ),
  );
  const observation = new MachineSessionObservation(
    read,
    () => Promise.resolve([version]),
    { waitMs: 30_000, reuseMs: 30_000 },
  );
  const query = "audience=session&host=claude&session=thread+%26+work";
  const overview = await answer(observation, "");
  expect(JSON.stringify(overview)).not.toContain(
    "Check the latest instructions",
  );
  const scoped = await answer(observation, query);
  const parsed = retainedSessionReadSchema.parse(scoped);
  expect(parsed.kind).toBe("found");
  if (parsed.kind !== "found") throw new Error("Expected retained record");
  expect(overview).toMatchObject({ historyRevision: parsed.revision });
  expect(scoped).toEqual({ kind: "found", revision: parsed.revision, record });
  expect(
    await answer(observation, "audience=session&host=claude&session=open"),
  ).toEqual({ kind: "missing" });
  expect(read).toHaveBeenCalledTimes(1);

  version = 1;
  expect(await answer(observation, query)).toEqual({ kind: "missing" });
  expect(read).toHaveBeenCalledTimes(2);
});

test("a store that could not be read does not report the session missing", async () => {
  const unreadable = await observedMachineRecords(undefined);
  const observation = new MachineSessionObservation(
    () => Promise.resolve({ ...makeMe.aMachineAnswer.please(), ...unreadable }),
    () => Promise.resolve([0]),
    { waitMs: 30_000, reuseMs: 30_000 },
  );
  expect(
    await answer(observation, "audience=session&host=claude&session=unknown"),
  ).toEqual({ kind: "unreadable" });
});

test.each([
  "audience=session&session=there",
  "audience=session&host=claude&session=",
  "audience=session&host=unknown&session=there",
  "audience=session&host=claude&session=one&session=two",
  "audience=session&host=claude&session=there&source=other",
  "audience=history&host=claude&session=there",
])("refuses invalid retained session scope %s", (query) => {
  expect(() => sessionsRequest(url(query), {})).toThrow(
    "The sessions request is malformed.",
  );
});
