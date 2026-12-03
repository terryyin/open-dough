// Pruned session history cases: origin's trunk with an older record pruned,
// then a linked, a standalone, a misplaced and a live record published and
// all but the live one pruned by a merge, then the older record re-added and
// pruned again, then an unrelated commit.
import { randomUUID } from "node:crypto";
import { renameSync, rmSync } from "node:fs";
import path from "node:path";
import { onTestFinished, vi } from "vitest";
import {
  backlogPath,
  type RepositoryBuilder,
} from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { knownSource } from "../../server/sessionAdmission.ts";
import { performPublishedSessionHistoryRead } from "../../server/publishedSessionHistoryRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import type { PublishedSessionRecord } from "../../src/publishedSessionRecord.ts";
import { commitDeclaredRevision } from "../../../Distribution/tests/support/repository-revision-commit.mjs";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  appendConfiguredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import { aDoneCaptureCase } from "./doneCaptureCaseBuilder.ts";
import { fixtureRepository, stubFixtureHome } from "./fixtureHome.ts";
import { recordPublished } from "./publishedSessionCase.ts";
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

type SessionRecordBuilder = typeof makeMe.aSessionRecord;

const twoRangeEdits = (history: RepositoryBuilder<"base">) =>
  history
    .withRevision("first edit", { files: { "first.md": "first\n" } })
    .withRevision("between", { files: { "between.md": "between\n" } })
    .withRevision("second edit", { files: { "second.md": "second\n" } })
    .withRevision("published backlog", {
      files: { [backlogPath]: "# Product Backlog\n" },
    });

// A configured project whose origin's trunk published an expired record of
// two ranges, pruned it and then changed later; `record` shapes the record
// from its two recorded pairs. This machine never synced its Review
// repository, and the execution checkout is retired.
export async function aPrunedTwoRangeSession(
  record: (builder: SessionRecordBuilder) => SessionRecordBuilder = (b) => b,
) {
  const { checkout } = await aDoneCaptureCase()
    .withHistory(twoRangeEdits)
    .withOrigin()
    .please();
  const { integration, fixture, revisions } = checkout;
  const origin = "origin" in checkout ? checkout.origin : undefined;
  if (typeof origin !== "string")
    throw new Error("Missing the declared origin.");
  stubFixtureHome(fixture, origin);
  const unmount = mountProjectConfiguration("development");
  onTestFinished(() => {
    unmount();
    vi.unstubAllEnvs();
  });
  const first = { base: checkout.base, candidate: revisions["first edit"] };
  const second = {
    base: revisions["between"],
    candidate: revisions["second edit"],
  };
  const recorded = record(
    makeMe.aSessionRecord
      .closing(first)
      .andClosing(second)
      .closedAt(expiredClose),
  ).please();
  await recordPublished(integration, recorded);
  rmSync(path.join(integration, pathOf(recorded.sessionId)));
  await commitDeclaredRevision(integration, {
    name: "pruned",
    files: { "pruned.md": "pruned\n" },
  });
  await commitDeclaredRevision(integration, {
    name: "later trunk",
    files: { "later.md": "later\n" },
  });
  await git(integration, "push", "--quiet", "origin", "main");
  renameSync(integration, `${integration}-retired`);
  appendConfiguredProject(
    makeMe.aConfiguredProject
      .with({
        id: "open-dough",
        label: "Open Dough",
        repository: fixtureRepository,
        backlogPath,
        localPath: `${integration}-retired`,
      })
      .please(),
  );
  return {
    source: knownSource("open-dough"),
    record: recorded,
    first,
    second,
    machine: fixture,
  };
}

// The pin the project's first session history page answers, holding the
// opened record.
export async function historyPin({
  source,
  record,
}: {
  readonly source: ReturnType<typeof knownSource>;
  readonly record: PublishedSessionRecord;
}) {
  const read = parseRequestedRead(new URLSearchParams({ sessions: "history" }));
  if (read.kind !== "published-session-history")
    throw new Error(`Expected a session history read: ${read.kind}`);
  const outcome = await performPublishedSessionHistoryRead(
    source,
    read,
    new ProjectRefresh(),
    new AbortController().signal,
    now,
  );
  if (outcome.kind !== "answered" || !("sessionHistory" in outcome.answer))
    throw new Error("Expected a session history answer.");
  const history = outcome.answer.sessionHistory;
  if (history.kind !== "answered") throw new Error(history.reason);
  if (!history.sessions.some((s) => s.sessionId === record.sessionId))
    throw new Error("The history does not hold the opened record.");
  return history.pin;
}
