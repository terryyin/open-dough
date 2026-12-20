// The sessions the project published close records for about the stories a
// read names, at the snapshot's revision: the local boundary's
// published-session listing (`../server/publishedSessionsRead.ts`,
// `sessions=published`), asked by `./shownPublishedSessions.ts`. A failed read
// is a gap, never an empty set.

import { isCurrentSessionRecord } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { z } from "zod";
import { boardGet, commitSha, unexpectedAnswer } from "./authenticatedGet.ts";
import { publishedSessionsRead } from "./authenticatedReadRules.ts";
import {
  publishedSessionRecordSchema,
  type PublishedSessionRecord,
} from "./publishedSessionRecord.ts";
import type { PublishedSource } from "./publishedSource.ts";
import {
  headedGapCause,
  unavailableGap,
  type UnavailableGap,
} from "./readWaitBound.ts";
import { sessionHistoryQuery } from "./sessionHistory.ts";

type PublishedSessions =
  | UnavailableGap
  | {
      readonly status: "listed";
      readonly sessions: readonly PublishedSessionRecord[];
    };

const okListing = z.object({
  revision: commitSha,
  sessions: z.array(publishedSessionRecordSchema),
});

// The records published at `revision` about `stories`, named by their history
// keys, through the local authenticated read boundary; throws when it cannot.
export async function listPublishedSessionsAt(
  source: PublishedSource,
  revision: string,
  stories: ReadonlySet<string>,
  signal: AbortSignal,
): Promise<readonly PublishedSessionRecord[]> {
  const reading = `the published sessions of ${source.repository} at ${revision}`;
  const { parameter, value } = publishedSessionsRead;
  const named = sessionHistoryQuery({ keys: stories, latest: 0 }).toString();
  const answer = await boardGet(
    `source=${encodeURIComponent(source.id)}&revision=${encodeURIComponent(revision)}&${parameter}=${value}&${named}`,
    reading,
    signal,
  );
  const parsed = okListing.safeParse(answer.body);
  if (!parsed.success || parsed.data.revision !== revision)
    throw unexpectedAnswer(reading);
  answer.accept();
  return parsed.data.sessions;
}

const unreadProblem = "Published sessions could not be read.";

// The sessions `list` answers, or the gap that keeps them unknown.
export async function readPublishedSessions(
  list: (signal: AbortSignal) => Promise<readonly PublishedSessionRecord[]>,
  untilEither: AbortSignal,
  bound: AbortSignal,
): Promise<PublishedSessions> {
  try {
    return { status: "listed", sessions: await list(untilEither) };
  } catch (error) {
    return unavailableGap(
      headedGapCause(
        unreadProblem,
        error,
        untilEither,
        bound,
        "the published sessions",
      ),
    );
  }
}

export const currentSessionRecords = (
  records: readonly PublishedSessionRecord[],
  now: Date,
) => records.filter((record) => isCurrentSessionRecord(record, now));
