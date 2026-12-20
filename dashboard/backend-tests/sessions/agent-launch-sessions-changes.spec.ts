// A viewer reading changes and holding the overview's preceding distinct
// revision is answered with the changes since it
// (../../server/machineSessionsAnswer.ts), which reconstruct the current
// overview through the shared contract (../../src/machineSessionsChanges.ts).
// Any other base, or a viewer not reading changes, is answered as before.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import {
  machineSessionsChangesSchema,
  reconstructedOverview,
} from "../../src/machineSessionsChanges.ts";
import {
  machineSessionsReadSchema,
  sessionsChangesHeader,
  sessionsRevisionHeader,
} from "../../src/machineSessionsRevision.ts";
import { everyDoneSession as history } from "../../test-support/support/everyDoneSession.ts";
import { observedMachine } from "../../test-support/support/observedMachine.ts";

const now = "2026-11-25T09:00:00.000Z";

function observed(sessionId: string, done = true): LaunchWithState {
  const record = makeMe.aLaunchRecord
    .executing({ identity: `SEED-052#${sessionId}`, title: sessionId })
    .inClaudeSession({ sessionId })
    .launchedAt(now)
    .please();
  const entry = makeMe.anObservedLaunch
    .of(record)
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();
  return done ? { ...entry, doneAt: now } : entry;
}

const retained = [...Array(200).keys()].map((index) =>
  observed(`done-${index}`),
);
const open = observed("open", false);
const base = [open, ...retained];
const capable = (held: string) => ({
  [sessionsRevisionHeader]: held,
  [sessionsChangesHeader]: "1",
});

type Overview = Parameters<typeof reconstructedOverview>[0] & {
  readonly revision: string;
};

async function heldBase(
  sessions: ReturnType<typeof observedMachine>,
): Promise<Overview> {
  const read = machineSessionsReadSchema.parse(
    (await sessions.read({ history })).json,
  );
  if ("unchanged" in read || read.revision === undefined)
    throw new Error("Expected a full answer");
  return { ...read, revision: read.revision };
}

test.each([
  {
    change: "a record replaced",
    changed: [{ ...open, doneAt: now }, ...retained],
  },
  {
    change: "a record added",
    changed: [observed("new", false), open, ...retained],
  },
  { change: "a record removed", changed: [open, ...retained.slice(1)] },
  {
    change: "records reordered",
    changed: [
      ...retained.slice(5, 6),
      open,
      ...retained.filter((entry) => entry !== retained[5]),
    ],
  },
])(
  "with $change, the changes reconstruct the same revision's full overview in fewer bytes",
  async ({ changed }) => {
    const sessions = observedMachine(base);
    const held = await heldBase(sessions);
    sessions.update(changed);
    const compact = await sessions.read({
      history,
      headers: capable(held.revision),
    });
    const full = await sessions.read({ history });
    const changes = machineSessionsChangesSchema.parse(compact.json);
    expect(
      machineSessionsReadSchema.parse(reconstructedOverview(held, changes)),
    ).toEqual(machineSessionsReadSchema.parse(full.json));
    expect(compact.bytes * 5).toBeLessThan(full.bytes);
  },
);

test("a repeated confirmation keeps the preceding distinct revision as a usable base", async () => {
  const sessions = observedMachine(base);
  const held = await heldBase(sessions);
  sessions.update([...base, observed("new")]);
  await sessions.read({ history });
  sessions.update([...base, observed("new")]);
  const { json } = await sessions.read({
    history,
    headers: capable(held.revision),
  });
  expect(machineSessionsChangesSchema.safeParse(json).success).toBe(true);
});

test.each([
  {
    holding: "an absent base",
    headers: () => ({ [sessionsChangesHeader]: "1" }),
  },
  { holding: "an unknown base", headers: () => capable("an-older-revision") },
  {
    holding: "a known base without reading changes",
    headers: (held: string) => ({ [sessionsRevisionHeader]: held }),
  },
])("$holding is answered in full", async ({ headers }) => {
  const sessions = observedMachine(base);
  const held = await heldBase(sessions);
  sessions.update([observed("new", false), ...base]);
  const { json } = await sessions.read({
    history,
    headers: headers(held.revision),
  });
  expect(json).toEqual((await sessions.read({ history })).json);
});

test("a capable viewer holding the current revision is answered unchanged", async () => {
  const sessions = observedMachine(base);
  const held = await heldBase(sessions);
  const { json } = await sessions.read({
    history,
    headers: capable(held.revision),
  });
  expect(json).toEqual({ revision: held.revision, unchanged: true });
});
