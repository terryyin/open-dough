// The published-session listing lists the valid session close records at their
// own paths beside the backlog for the stories the read names.

import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  performPublishedSessionsRead,
  type PublishedSessionsRead,
} from "../../server/publishedSessionsRead.ts";
import { storyHistoryKey } from "../../src/sessionHistory.ts";
import { runGh } from "../../server/ghRead.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { opened } from "./verifiedOriginTrunkCase.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource
  .with({
    ...makeMe.aPublishedSource.pygardon.please(),
    backlogPath: "planning/team/WORK.md",
  })
  .please();
const revision = "a1".repeat(20);
const sessionsDirectory = "planning/team/sessions";

const atItsPath = (record: { sessionId: string }) => ({
  [sessionRecordPathBeside(source.backlogPath, record.sessionId)]:
    JSON.stringify(record),
});

const storyKeys = (...identities: readonly string[]) =>
  new Set(identities.map((identity) => storyHistoryKey(source.id, identity)));

const shownStory = "SEED-1#shown";
const read: PublishedSessionsRead = {
  kind: "published-sessions-at",
  revision,
  stories: storyKeys(shownStory),
};

const readListing = (files: Readonly<Record<string, string>>, asked = read) =>
  performPublishedSessionsRead(
    source,
    asked,
    (directory) => {
      expect(directory).toBe(sessionsDirectory);
      return Promise.resolve(
        Object.keys(files).map((path, index) => ({
          name: path.slice(directory.length + 1),
          sha: index.toString(16).padStart(40, "0"),
        })),
      );
    },
    (listed) =>
      Promise.resolve(
        listed.map((file) => {
          const text = files[file.path];
          if (text === undefined)
            throw new Error(`Unexpected blob read: ${file.path}`);
          return { file, text };
        }),
      ),
  );

test("lists two valid published records in path order at the requested revision", async () => {
  const one = makeMe.aSessionRecord.forStory(shownStory).please();
  const other = makeMe.aSessionRecord.forStory(shownStory).please();
  const [first, last] =
    one.sessionId < other.sessionId ? [one, other] : [other, one];

  expect(
    await readListing({ ...atItsPath(last), ...atItsPath(first) }),
  ).toEqual({
    kind: "answered",
    answer: { revision, sessions: [first, last] },
  });
});

test("opens a published session from the verified pin without upstream calls", async () => {
  const project = makeMe.aPublishedSource.openDough.please();
  const session = makeMe.aSessionRecord.forStory(shownStory).please();
  const file = sessionRecordPathBeside(project.backlogPath, session.sessionId);
  const open = await opened(
    makeMe.aRepository
      .withRevision("published", { files: { [file]: JSON.stringify(session) } })
      .please(),
    project,
  );
  const { pinned, signal, repository } = open;
  const revision = repository.revisions.published;
  await expect(open.read()).resolves.toMatchObject({
    kind: "verified",
    revision,
  });
  const remote = stubRemoteRequestRecording(repository.fixture);
  await expect(
    performPublishedSessionsRead(
      project,
      {
        kind: "published-sessions-at",
        revision,
        stories: new Set([storyHistoryKey(project.id, shownStory)]),
      },
      pinned.lister(project, revision, signal),
      pinned.listReader(project, revision, signal),
    ),
  ).resolves.toEqual({
    kind: "answered",
    answer: { revision, sessions: [session] },
  });
  expect(runGh).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
});

test("skips malformed records and valid records at another UUID's path", async () => {
  const valid = makeMe.aSessionRecord.forStory(shownStory).please();
  const misplaced = makeMe.aSessionRecord.forStory(shownStory).please();

  expect(
    await readListing({
      ...atItsPath(valid),
      [sessionRecordPathBeside(source.backlogPath, randomUUID())]: "not json",
      [sessionRecordPathBeside(source.backlogPath, randomUUID())]:
        JSON.stringify({
          version: 2,
        }),
      [sessionRecordPathBeside(source.backlogPath, randomUUID())]:
        JSON.stringify(misplaced),
    }),
  ).toEqual({
    kind: "answered",
    answer: { revision, sessions: [valid] },
  });
});

test("a read naming stories lists exactly their valid records in path order", async () => {
  const at = (first: string) =>
    `${first.repeat(8)}-cafe-4000-8000-112233445566`;
  const refined = makeMe.aSessionRecord
    .identifiedBy(at("1"))
    .forRefinementOf("SEED-1#shown")
    .please();
  const unshown = makeMe.aSessionRecord
    .identifiedBy(at("2"))
    .forExecutionOf("SEED-2#unshown")
    .please();
  const alsoShown = makeMe.aSessionRecord
    .identifiedBy(at("3"))
    .forExecutionOf("SEED-3#also-shown")
    .please();
  const executed = makeMe.aSessionRecord
    .identifiedBy(at("4"))
    .forExecutionOf("SEED-1#shown")
    .please();
  const storyless = makeMe.aSessionRecord.identifiedBy(at("5")).please();
  const misplaced = makeMe.aSessionRecord.forStory("SEED-1#shown").please();

  expect(
    await readListing(
      {
        ...atItsPath(storyless),
        ...atItsPath(executed),
        ...atItsPath(alsoShown),
        ...atItsPath(unshown),
        ...atItsPath(refined),
        [sessionRecordPathBeside(source.backlogPath, randomUUID())]:
          JSON.stringify(misplaced),
      },
      {
        ...read,
        stories: storyKeys(
          "SEED-3#also-shown",
          "SEED-1#shown",
          "SEED-4#without-records",
        ),
      },
    ),
  ).toEqual({
    kind: "answered",
    answer: { revision, sessions: [refined, alsoShown, executed] },
  });
});

test("a read naming only a story without records answers no sessions", async () => {
  const other = makeMe.aSessionRecord.forStory("SEED-1#other").please();

  expect(
    await readListing(atItsPath(other), {
      ...read,
      stories: storyKeys("SEED-4#without-records"),
    }),
  ).toEqual({ kind: "answered", answer: { revision, sessions: [] } });
});

test("lists a session record of several ordered ranges", async () => {
  const twoRanges = makeMe.aSessionRecord
    .forStory(shownStory)
    .andClosing({ base: "c".repeat(40), candidate: "d".repeat(40) })
    .please();

  expect(await readListing(atItsPath(twoRanges))).toEqual({
    kind: "answered",
    answer: { revision, sessions: [twoRanges] },
  });
});

test("answers with no sessions when the directory lists no files", async () => {
  expect(await readListing({})).toEqual({
    kind: "answered",
    answer: { revision, sessions: [] },
  });
});

test("propagates a directory listing refusal", async () => {
  const refusal = new Error(
    "The published sessions directory could not be read",
  );

  await expect(
    performPublishedSessionsRead(
      source,
      read,
      () => Promise.reject(refusal),
      () => Promise.reject(new Error("Unexpected blob read")),
    ),
  ).rejects.toBe(refusal);
});
