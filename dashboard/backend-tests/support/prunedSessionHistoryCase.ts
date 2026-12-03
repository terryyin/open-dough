// Pruned session history cases: origin's trunk with an older record pruned,
// then a linked, a standalone, a misplaced and a live record published and
// all but the live one pruned by a merge, then the older record re-added and
// pruned again, then an unrelated commit.
import { randomUUID } from "node:crypto";
import path from "node:path";
import { onTestFinished } from "vitest";
import {
  backlogPath,
  type RepositoryBuilder,
} from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { knownSource } from "../../server/sessionAdmission.ts";
import { configuredFixtureProject } from "./fixtureProject.ts";

export const now = new Date("2026-12-01T00:00:00.000Z");
const expiredClose = "2026-06-01T10:00:00.000Z";
const pair = { base: "a".repeat(40), candidate: "b".repeat(40) };

const expired = () =>
  makeMe.aSessionRecord.closing(pair).closedAt(expiredClose);
export const linked = expired().forStory("SEED-418#recover").please();
export const standalone = expired().please();
export const older = expired().please();
export const live = expired().please();
export const misplaced = expired().please();

const pathOf = (sessionId: string) =>
  sessionRecordPathBeside(backlogPath, sessionId);
export const atItsPath = (...records: { sessionId: string }[]) =>
  Object.fromEntries(
    records.map((record) => [pathOf(record.sessionId), JSON.stringify(record)]),
  );
const wrongPath = pathOf(randomUUID());

const prunedHistory = <Name extends string>(history: RepositoryBuilder<Name>) =>
  history
    .withRevision("older", { files: atItsPath(older) })
    .withRevision("older pruned", { remove: [pathOf(older.sessionId)] })
    .withRevision("recorded", {
      files: {
        ...atItsPath(linked, standalone, live),
        [wrongPath]: JSON.stringify(misplaced),
      },
    })
    .withRevision("side", { files: { "side.md": "side\n" } })
    // A non-fast-forward merge prunes them against its first parent.
    .withRevision("pruned", {
      parents: ["recorded", "side"],
      remove: [
        pathOf(linked.sessionId),
        pathOf(standalone.sessionId),
        wrongPath,
      ],
    })
    .withRevision("readded", { files: atItsPath(older) })
    .withRevision("repruned", { remove: [pathOf(older.sessionId)] })
    .withRevision("unrelated", { files: { "later.md": "later\n" } });

// The pruned trunk in a bare origin.
export async function aPrunedTrunk() {
  const repository = await materializeRepository(
    prunedHistory(makeMe.aRepository).please(),
  );
  onTestFinished(() => repository.cleanup());
  const { origin, revisions } = repository;
  return { repository: origin, pin: revisions.unrelated, revisions };
}

// A configured project whose origin holds the pruned trunk, on a machine that
// never synced its Review repository and holds no execution checkout or
// launch records.
export async function aConfiguredPrunedProject() {
  const { repository } = await configuredFixtureProject(
    prunedHistory(makeMe.aRepository).please(),
    ({ fixture }) => path.join(fixture, "retired"),
  );
  const { origin, revisions } = repository;
  return { origin, revisions, source: knownSource("open-dough") };
}
