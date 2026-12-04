import { randomUUID } from "node:crypto";
import path from "node:path";
import { backlogPath } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { knownSource } from "../../server/sessionAdmission.ts";
import { performPublishedSessionHistoryRead } from "../../server/publishedSessionHistoryRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import {
  sessionHistoryQuery,
  type SessionHistoryPage,
} from "../../src/sessionHistoryReadSource.ts";
import { commitDeclaredRevision } from "../../../Distribution/tests/support/repository-revision-commit.mjs";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { recordPublished } from "./publishedSessionCase.ts";
import { caseRefresh, configuredFixtureProject } from "./fixtureProject.ts";

const expiredClose = "2026-06-01T10:00:00.000Z";
const pair = { base: "a".repeat(40), candidate: "b".repeat(40) };
const expired = () =>
  makeMe.aSessionRecord.closing(pair).closedAt(expiredClose);
const pathOf = (sessionId: string) =>
  sessionRecordPathBeside(backlogPath, sessionId);
const atItsPath = (...records: { sessionId: string }[]) =>
  Object.fromEntries(
    records.map((record) => [pathOf(record.sessionId), JSON.stringify(record)]),
  );

export async function aConfiguredPrunedProject() {
  const linked = expired().forStory("SEED-418#recover").please();
  const standalone = expired().please();
  const older = expired().please();
  const readded = expired().please();
  const recent = expired().closedAt("2026-11-30T00:00:00Z").please();
  const wrongPath = pathOf(randomUUID());
  const history = makeMe.aRepository
    .withRevision("older", { files: atItsPath(older, readded) })
    .withRevision("older pruned", {
      remove: [pathOf(older.sessionId), pathOf(readded.sessionId)],
    })
    .withRevision("recorded", {
      files: {
        ...atItsPath(linked, standalone, readded, recent),
        [wrongPath]: JSON.stringify(expired().please()),
      },
    })
    .withRevision("side", { files: { "side.md": "side\n" } })
    .withRevision("pruned", {
      parents: ["recorded", "side"],
      remove: [
        pathOf(linked.sessionId),
        pathOf(standalone.sessionId),
        pathOf(recent.sessionId),
        wrongPath,
      ],
    })
    .withRevision("readded", { files: atItsPath(older) })
    .withRevision("repruned", { remove: [pathOf(older.sessionId)] })
    .withRevision("unrelated", { files: { "later.md": "later\n" } })
    .please();
  const { repository } = await configuredFixtureProject(
    history,
    retiredCheckout,
  );
  return { ...repository, linked, standalone, older };
}

const retiredCheckout = ({ fixture }: { fixture: string }) =>
  path.join(fixture, "retired");

export async function aPrunedTwoRangeSession() {
  const { repository, home } = await configuredFixtureProject(
    makeMe.aRepository
      .withRevision("base")
      .withRevision("first edit", { files: { "first.md": "first\n" } })
      .withRevision("between", { files: { "between.md": "between\n" } })
      .withRevision("second edit", { files: { "second.md": "second\n" } })
      .please(),
    retiredCheckout,
  );
  const { integration, revisions } = repository;
  const first = { base: revisions.base, candidate: revisions["first edit"] };
  const second = {
    base: revisions.between,
    candidate: revisions["second edit"],
  };
  const record = makeMe.aSessionRecord
    .closing(first)
    .andClosing(second)
    .forStory("SEED-418#recover")
    .closedAt(expiredClose)
    .please();
  await recordPublished(integration, record);
  await commitDeclaredRevision(integration, {
    remove: [pathOf(record.sessionId)],
    files: { "later.md": "later\n" },
  });
  await git(integration, "push", "--quiet", "origin", "main");
  return { record, first, second, home };
}

export async function readHistory(page?: SessionHistoryPage) {
  const source = knownSource("open-dough");
  const read = parseRequestedRead(sessionHistoryQuery(source, page));
  if (read.kind !== "published-session-history")
    throw new Error(`Expected a session history read: ${read.kind}`);
  const outcome = await performPublishedSessionHistoryRead(
    source,
    read,
    caseRefresh(),
    new AbortController().signal,
  );
  if (outcome.kind !== "answered" || !("sessionHistory" in outcome.answer))
    throw new Error("Expected a session history answer.");
  return outcome.answer.sessionHistory;
}
