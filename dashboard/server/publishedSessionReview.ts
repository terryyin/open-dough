// A story's session review read from its published close record: the
// UUID resolves through the configured project's published revision, and the
// recorded pair is read from that project's Git objects alone. No launch
// history is needed. A record is read as valid only at its own UUID's path,
// here and in the published-session listing (`./publishedSessionsRead.ts`).
import {
  isCurrentSessionRecord,
  isSessionId,
  sessionRecordPathBeside,
  sharedCheckoutUncertainty,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import type {
  ReviewSyncFailure,
  StoryReview,
} from "../src/storyReviewContract.ts";
import { defaultGitOutputLimit, runGit } from "./gitRunner.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { publishedRecordFromText } from "./publishedSessionRecordText.ts";
import { retainedCommitPairFiles } from "./retainedReviewPair.ts";
import { failedSyncExplanation } from "./reviewRepository.ts";
import {
  admissionBound,
  belongsOnRetainedPair,
  throwIfRequestAborted,
  type AdmittedReviewedFile,
  type HistoricalReviewedFileFields,
} from "./storyReviewHistoricalFileAdmission.ts";

// What the published read needs: the Review repository, the published
// revision it reads records from, and the configured backlog path.
export interface PublishedSessionSource {
  readonly repository: string;
  readonly revision: string;
  readonly backlogPath: string;
}

export const unknownSession = () =>
  new RefusedRequest(404, "This project published no such session.");

// A file or pair outside the session's recorded ranges.
export const foreignSessionFile = () =>
  new RefusedRequest(
    409,
    "The file or comparison does not belong to this session's published changes.",
  );

// A session open whose sync failed before its record reached the last sync.
export const unsyncedSessionReview = (
  failure: ReviewSyncFailure,
): StoryReview => ({
  kind: "landing-unavailable",
  comparison: "published-session",
  explanation: failedSyncExplanation(failure),
});

// The record a published file holds, undefined unless it is valid and sits at
// its own UUID's path.
export async function publishedRecordAt(
  source: PublishedSessionSource,
  path: string,
  signal: AbortSignal,
): Promise<PublishedSessionRecord | undefined> {
  const { stdout } = await runGit(["show", `${source.revision}:${path}`], {
    cwd: source.repository,
    signal,
    maxBuffer: defaultGitOutputLimit,
  });
  return publishedRecordFromText(source.backlogPath, path, stdout);
}

// The record a UUID names, answered as unpublished once past its window at
// `now`.
export async function publishedSessionRecord(
  source: PublishedSessionSource,
  session: string,
  now: Date,
  signal: AbortSignal,
): Promise<PublishedSessionRecord> {
  if (!isSessionId(session)) {
    throw new RefusedRequest(400, "The review session is malformed.");
  }
  const file = sessionRecordPathBeside(source.backlogPath, session);
  let record: PublishedSessionRecord | undefined;
  try {
    record = await publishedRecordAt(source, file, signal);
  } catch {
    signal.throwIfAborted();
    throw unknownSession();
  }
  if (record === undefined || !isCurrentSessionRecord(record, now))
    throw unknownSession();
  return record;
}

// The files of one recorded pair, read from the Review repository's objects.
const recordedPairFiles = (
  repository: string,
  { base, candidate }: PublishedSessionRecord["ranges"][number],
  signal: AbortSignal,
) => retainedCommitPairFiles({ repository, base, revision: candidate }, signal);

// The recorded range a review selects by position; the first unless named.
function selectedRange(
  record: PublishedSessionRecord,
  run: string | undefined,
) {
  const range = record.ranges[run === undefined ? 0 : Number(run)];
  if (range === undefined)
    throw new RefusedRequest(
      409,
      "The selected comparison does not belong to this session's published changes.",
    );
  return range;
}

// A published review whose recorded changes could not be read: one session's,
// or the chosen sessions' when reviewed together.
export const unreadPublishedChanges = (
  missing: "repository" | "objects" | "changes",
  of: "session" | "chosen sessions" = "session",
): StoryReview => {
  const whose = {
    session: "This session's",
    "chosen sessions": "The chosen sessions'",
  }[of];
  return {
    kind: "landing-unavailable",
    comparison: "published-session",
    explanation: {
      repository: "This project's Review repository is missing or unreadable.",
      objects: `${whose} published commits are not in this project's Review repository.`,
      changes: `${whose} published changes could not be read.`,
    }[missing],
  };
};

export async function publishedSessionReview(
  source: PublishedSessionSource,
  identity: string,
  session: string,
  run: string | undefined,
  now: Date,
  signal: AbortSignal,
): Promise<StoryReview> {
  const record = await publishedSessionRecord(source, session, now, signal);
  requireStoryMembership(record, identity);
  return recordedRangeReview(source.repository, record, run, signal);
}

// The comparison of the recorded range a review selects, read from the Review
// repository's objects, with the record's story when it carries one. Current
// and recovered session reviews share it.
export async function recordedRangeReview(
  repository: string,
  record: PublishedSessionRecord,
  run: string | undefined,
  signal: AbortSignal,
): Promise<StoryReview> {
  const range = selectedRange(record, run);
  const read = await recordedPairFiles(repository, range, signal);
  if ("missing" in read) return unreadPublishedChanges(read.missing);
  return {
    kind: "published-session",
    session: {
      closedAt: record.closedAt,
      ...(record.story === undefined ? {} : { story: record.story }),
      ...(range.uncertainty === sharedCheckoutUncertainty && { shared: true }),
    },
    ...(record.ranges.length === 1
      ? {}
      : {
          ranges: record.ranges.length,
          selectedRun: String(record.ranges.indexOf(range)),
        }),
    baseline: range.base,
    tree: range.candidate,
    files: read.files,
  };
}

export function requireStoryMembership(
  record: PublishedSessionRecord,
  identity: string,
): void {
  if (record.story !== identity)
    throw new RefusedRequest(
      409,
      "The published session does not belong to this story.",
    );
}

// A file read admits only the literal path of one of this session's recorded
// pairs.
export async function admitPublishedSessionFile(
  source: PublishedSessionSource,
  session: string,
  file: HistoricalReviewedFileFields,
  now: Date,
  signal: AbortSignal,
  expectedStory: string,
): Promise<AdmittedReviewedFile> {
  const record = await publishedSessionRecord(source, session, now, signal);
  requireStoryMembership(record, expectedStory);
  return admitRecordedFile(source.repository, record, file, signal);
}

// The one file admission over a session record, current or recovered: only
// the literal path of one of its recorded pairs.
export async function admitRecordedFile(
  repository: string,
  record: PublishedSessionRecord,
  file: HistoricalReviewedFileFields,
  signal: AbortSignal,
): Promise<AdmittedReviewedFile> {
  const range = record.ranges.find(
    ({ base, candidate }) => base === file.baseline && candidate === file.tree,
  );
  const read =
    range !== undefined &&
    (await recordedPairFiles(repository, range, admissionBound(signal)));
  throwIfRequestAborted(signal);
  if (!read || "missing" in read || !belongsOnRetainedPair(read.files, file))
    throw foreignSessionFile();
  return { repository, ...file };
}
