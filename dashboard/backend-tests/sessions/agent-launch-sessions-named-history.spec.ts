// A sessions read naming Done history (../../src/sessionHistory.ts) is
// answered with every open session, exactly the Done listings it names and how
// many each project keeps (../../server/machineSessionsFragments.ts). A held
// read repeating its history is answered unchanged or with that history's
// changes alone (../../server/machineSessionsAnswer.ts).
import { gunzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { machineSessionsChangesSchema } from "../../src/machineSessionsChanges.ts";
import {
  machineSessionsReadSchema,
  sessionsChangesHeader,
  sessionsRevisionHeader,
} from "../../src/machineSessionsRevision.ts";
import {
  referenceHistoryKey,
  storyHistoryKey,
  type SessionHistory,
} from "../../src/sessionHistory.ts";
import { observedMachine } from "../../test-support/support/observedMachine.ts";

const at = (minute: number) =>
  new Date(Date.UTC(2026, 10, 25, 9, minute)).toISOString();

const story = (name: string) => `SEED-052#${name}`;

type Kept = {
  readonly story: string;
  readonly source?: string;
  readonly reference?: string;
  readonly doneAt?: string;
};

function session(
  sessionId: string,
  { story: name, source = "open-dough", reference, doneAt }: Kept,
): LaunchWithState {
  const launch = makeMe.aLaunchRecord
    .executing({ identity: story(name), title: name, source })
    .inClaudeSession({ sessionId })
    .launchedAt(at(0));
  if (reference !== undefined)
    launch.reportingThrough({
      origin: "http://127.0.0.1:5173/",
      reference,
      command: "node report.mjs",
    });
  if (doneAt !== undefined) launch.markedDoneAt(doneAt);
  return makeMe.anObservedLaunch
    .of(launch.please())
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();
}

const reference = "00000000-0000-4000-8000-000000000001";
const open = session("open", { story: "board" });
const oldest = session("oldest", { story: "board", doneAt: at(1) });
const referred = session("referred", {
  story: "launched-elsewhere",
  reference,
  doneAt: at(2),
});
const elsewhere = session("elsewhere", {
  story: "board",
  source: "pygardon",
  doneAt: at(3),
});
const tiedB = session("tied-b", { story: "other", doneAt: at(4) });
const tiedA = session("tied-a", { story: "other", doneAt: at(4) });
const kept = [oldest, open, referred, elsewhere, tiedB, tiedA];

const naming = (keys: readonly string[] = [], latest = 0): SessionHistory => ({
  keys: new Set(keys),
  latest,
});
const boardKey = storyHistoryKey("open-dough", story("board"));
const referenceKey = referenceHistoryKey("open-dough", reference);

type Machine = ReturnType<typeof observedMachine>;

async function whole(sessions: Machine, history: SessionHistory) {
  const { json } = await sessions.read({ history });
  const read = machineSessionsReadSchema.parse(json);
  if ("unchanged" in read || read.revision === undefined)
    throw new Error("Expected a whole answer");
  return { ...read, revision: read.revision };
}

const held = (sessions: Machine, history: SessionHistory, revision: string) =>
  sessions.read({
    history,
    headers: {
      [sessionsRevisionHeader]: revision,
      [sessionsChangesHeader]: "1",
    },
  });

const ids = (records: readonly LaunchWithState[]) =>
  records.map((record) => record.session.sessionId);

test.each([
  {
    named: "a story, in its own project only",
    history: naming([boardKey]),
    listed: ["oldest", "open"],
  },
  {
    named: "the same story identity in another project",
    history: naming([storyHistoryKey("pygardon", story("board"))]),
    listed: ["open", "elsewhere"],
  },
  {
    named: "a reporting reference launched under another story",
    history: naming([referenceKey]),
    listed: ["open", "referred"],
  },
  {
    named: "the latest one of two tied completions",
    history: naming([], 1),
    listed: ["open", "tied-a"],
  },
  {
    named: "the latest over all projects",
    history: naming([], 3),
    listed: ["open", "elsewhere", "tied-b", "tied-a"],
  },
  {
    named: "a story, a reference and latest that overlap, each session once",
    history: naming([boardKey, referenceKey], 5),
    listed: ["oldest", "open", "referred", "elsewhere", "tied-b", "tied-a"],
  },
  {
    named: "a story without sessions",
    history: naming([storyHistoryKey("open-dough", story("none"))]),
    listed: ["open"],
  },
])("naming $named lists $listed", async ({ history, listed }) => {
  const answer = await whole(observedMachine(kept), history);
  expect(ids(answer.records)).toEqual(listed);
});

test("the Done counts cover the sessions the named history leaves out", async () => {
  const answer = await whole(observedMachine(kept), naming([boardKey]));
  expect(answer.doneCounts).toEqual({ "open-dough": 4, pygardon: 1 });
});

test("a read naming no history lists the open sessions and counts the Done ones", async () => {
  const { json } = await observedMachine(kept).read();
  const read = machineSessionsReadSchema.parse(json);
  if ("unchanged" in read) throw new Error("Expected a whole answer");
  expect(ids(read.records)).toEqual(["open"]);
  expect(read.doneCounts).toEqual({ "open-dough": 4, pygardon: 1 });
});

test("a held read repeating its history is answered unchanged", async () => {
  const sessions = observedMachine(kept);
  const history = naming([boardKey]);
  const { revision } = await whole(sessions, history);
  expect((await held(sessions, history, revision)).json).toEqual({
    revision,
    unchanged: true,
  });
});

test.each([
  {
    change: "an open session of a named story marked Done becomes its listing",
    history: naming([boardKey]),
    updated: [
      oldest,
      session("open", { story: "board", doneAt: at(9) }),
      ...kept.slice(2),
    ],
    changed: ["claude:open"],
    order: [[0, 2]],
    count: 5,
  },
  {
    change: "an open session of another story marked Done is removed",
    history: naming([referenceKey]),
    updated: [
      oldest,
      session("open", { story: "board", doneAt: at(9) }),
      ...kept.slice(2),
    ],
    changed: [],
    order: [[1, 1]],
    count: 5,
  },
  {
    change: "a newer completion takes the place of the oldest of the latest",
    history: naming([], 1),
    updated: [...kept, session("newer", { story: "other", doneAt: at(9) })],
    changed: ["claude:newer"],
    order: [[0, 1], "claude:newer"],
    count: 5,
  },
])("$change", async ({ history, updated, changed, order, count }) => {
  const sessions = observedMachine(kept);
  const { revision } = await whole(sessions, history);
  sessions.update(updated);
  const { json } = await held(sessions, history, revision);
  const changes = machineSessionsChangesSchema.parse(json);
  expect(Object.keys(changes.records)).toEqual(changed);
  expect(changes.order).toEqual(order);
  expect(changes.fields).toEqual({
    doneCounts: { "open-dough": count, pygardon: 1 },
  });
  for (const listing of Object.values(changes.records))
    expect(listing).toMatchObject({ doneAt: at(9) });
});

test("two viewers naming different histories of one revision each decode their own gzip body", async () => {
  const sessions = observedMachine(kept);
  const decoded = async (history: SessionHistory) => {
    const { body, json } = await sessions.read({ history });
    expect(JSON.parse(gunzipSync(body).toString("utf8"))).toEqual(json);
    return machineSessionsReadSchema.parse(json);
  };
  const board = await decoded(naming([boardKey]));
  const referring = await decoded(naming([referenceKey]));
  expect(board.revision).toBe(referring.revision);
  expect(await decoded(naming([boardKey]))).toEqual(board);
  expect(board).not.toEqual(referring);
});

test("500 more Done sessions on other stories add less than 100 compressed bytes", async () => {
  const more = [...Array(500).keys()].map((index) =>
    session(`more-${String(index)}`, {
      story: `more-${String(index)}`,
      doneAt: at(0),
    }),
  );
  const history = naming([boardKey, referenceKey], 2);
  const before = await observedMachine(kept).read({ history });
  const after = await observedMachine([...kept, ...more]).read({ history });
  expect(after.bytes - before.bytes).toBeLessThan(100);
});
