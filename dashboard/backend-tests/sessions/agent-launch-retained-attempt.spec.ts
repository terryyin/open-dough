import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { agentLaunchEndpoint } from "../../src/agentLaunch.ts";
import { retainedAttemptReadSchema } from "../../src/machineSessionsRevision.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { sessionsRequest } from "../../server/sessionsAdmission.ts";

const knownId = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";
const absentId = "00000000-0000-4000-8000-000000000003";

const url = (query: string) =>
  new URL(`http://127.0.0.1${agentLaunchEndpoint}${query}`);

async function answer(observation: MachineSessionObservation, query: string) {
  const read = sessionsRequest(url(query), {});
  const { serialized } = await observation.answerFor(
    read,
    new AbortController().signal,
  );
  return JSON.parse(serialized) as unknown;
}

test("the retained attempt read reuses the overview's observation and answers by exact ID", async () => {
  const record = makeMe.aLaunchRecord
    .adHoc({ title: "Already reconciled" })
    .please();
  const known = makeMe.anAttemptObservation
    .of(
      makeMe.anAcceptedAttempt
        .adHoc()
        .withId(knownId)
        .launched(record.session)
        .settledAt("2026-11-25T09:00:00Z")
        .reconciledAt("2026-11-25T09:00:01Z")
        .please(),
    )
    .owned(false)
    .running(false)
    .please();
  const other = makeMe.anAttemptObservation
    .of(
      makeMe.anAcceptedAttempt
        .adHoc({ source: "pygardon" })
        .withId(otherId)
        .please(),
    )
    .owned(true)
    .running(true)
    .please();
  const read = vi.fn(() =>
    Promise.resolve(
      makeMe.aMachineAnswer
        .observingOpen(record)
        .answeringAttempts(known, other)
        .please(),
    ),
  );
  const observation = new MachineSessionObservation(
    read,
    () => Promise.resolve([0]),
    { waitMs: 30_000, reuseMs: 30_000 },
  );
  expect(await answer(observation, "")).toMatchObject({
    attempts: [other],
  });
  const scoped = await answer(
    observation,
    `?audience=attempt&attempt=${knownId}`,
  );
  expect(retainedAttemptReadSchema.parse(scoped)).toEqual({
    kind: "found",
    attempt: known,
  });
  expect(scoped).toEqual({ kind: "found", attempt: known });
  expect(
    await answer(observation, `?audience=attempt&attempt=${absentId}`),
  ).toEqual({ kind: "missing" });
  expect(read).toHaveBeenCalledTimes(1);
});

test("a missing ID cannot establish absence while the attempt store is unreadable", async () => {
  const observation = new MachineSessionObservation(
    () =>
      Promise.resolve(makeMe.aMachineAnswer.withUnreadableAttempts().please()),
    () => Promise.resolve([0]),
    { waitMs: 30_000, reuseMs: 30_000 },
  );
  expect(
    await answer(observation, `?audience=attempt&attempt=${absentId}`),
  ).toEqual({ kind: "unreadable" });
});

test.each([
  "audience=attempt",
  "audience=attempt&attempt=not-an-id",
  `audience=attempt&attempt=${knownId}&attempt=${knownId}`,
  `audience=attempt&attempt=${knownId}&audience=history`,
  `audience=attempt&attempt=${knownId}&project=another`,
  `audience=history&attempt=${knownId}`,
  `attempt=${knownId}`,
])("refuses invalid retained attempt scope %s", (query) => {
  expect(() => sessionsRequest(url(`?${query}`), {})).toThrow(
    "The sessions request is malformed.",
  );
});
