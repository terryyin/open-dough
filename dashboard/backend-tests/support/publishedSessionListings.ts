// Published-session listings asked of the real read boundary: session records
// at their paths beside the backlog, the query naming stories, and a verified
// trunk that advances from one revision's records to the next's.
import { onTestFinished } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  sessionRecordDirectoryBeside,
  sessionRecordPathBeside,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import {
  sessionHistoryQuery,
  storyHistoryKey,
} from "../../src/sessionHistory.ts";
import { publishMain } from "../../test-support/committedOriginRepo.ts";
import { boundaryFor } from "./heldBoardReads.ts";

const source = makeMe.aPublishedSource.openDough.please();

export type SessionRecord = ReturnType<typeof makeMe.aSessionRecord.please>;

export const sessionsDirectory = sessionRecordDirectoryBeside(
  source.backlogPath,
);

export const recordPath = (record: SessionRecord) =>
  sessionRecordPathBeside(source.backlogPath, record.sessionId);

export const filesOf = (...records: readonly SessionRecord[]) =>
  Object.fromEntries(
    records.map((record) => [recordPath(record), JSON.stringify(record)]),
  );

// The query naming `stories` of a project.
export function naming(stories: readonly string[], project = source.id) {
  const keys = new Set(stories.map((story) => storyHistoryKey(project, story)));
  return sessionHistoryQuery({ keys, latest: 0 }).toString();
}

// A verified trunk whose `first` revision holds `files` and whose `next` adds
// `added`, with the listing of named stories at a revision, asked with the
// answer a page holds.
export async function advancingListings(
  files: Readonly<Record<string, string>>,
  added: Readonly<Record<string, string>> = {},
) {
  const { origin, fixture, revisions, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("first", { files })
      .withRevision("next", { files: added })
      .withBranch("main", "first")
      .please(),
  );
  onTestFinished(cleanup);
  const { read, verify } = await boundaryFor(origin);
  await verify(revisions.first);
  return {
    fixture,
    revisions,
    advance: async () => {
      publishMain(origin, revisions.next);
      await verify(revisions.next);
    },
    listing: (revision: string, stories: readonly string[], base?: string) =>
      read(`&revision=${revision}&sessions=published&${naming(stories)}`, base),
  };
}
