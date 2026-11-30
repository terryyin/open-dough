// Several published sessions of a story reviewed together: every recorded
// range of the chosen sessions, in Git ancestry order of their candidates,
// applied from the first range's base. Each later range is restated onto the
// tree so far with its own base as the merge base, so work between chosen
// ranges, such as another writer's revision or a skipped session, is left
// out. A file read is admitted only on the recomputed combination.
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import {
  inseparableExplanation,
  type StoryReview,
} from "../src/storyReviewContract.ts";
import { sharedCheckoutUncertainty } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { checkAncestry, type GitCall } from "./gitRunner.ts";
import { RefusedRequest } from "./localOrigin.ts";
import {
  admitPublishedSessionFile,
  publishedSessionRecord,
  requireStoryMembership,
  unreadPublishedChanges,
  type PublishedSessionSource,
} from "./publishedSessionReview.ts";
import { retainedObjectsCall } from "./retainedReviewPair.ts";
import { directoryState } from "./sessionWorkspace.ts";
import { restatedPoint } from "./storyReviewComparison.ts";
import { changedFrom } from "./storyReviewFiles.ts";
import {
  admissionBound,
  belongsOnRetainedPair,
  throwIfRequestAborted,
  type AdmittedReviewedFile,
  type HistoricalReviewedFileFields,
} from "./storyReviewHistoricalFileAdmission.ts";

type Combination =
  | { readonly baseline: string; readonly tree: string }
  | { readonly conflicted: string; readonly sessions: string[] }
  | { readonly missing: "repository" | "objects" };

// The chosen sessions' records, in close order, each of the story.
async function chosenRecords(
  source: PublishedSessionSource,
  identity: string,
  sessions: readonly string[],
  now: Date,
  signal: AbortSignal,
) {
  const records = await Promise.all(
    [...new Set(sessions)].map((session) =>
      publishedSessionRecord(source, session, now, signal),
    ),
  );
  for (const record of records) requireStoryMembership(record, identity);
  return records.sort((a, b) => a.closedAt.localeCompare(b.closedAt));
}

type OwnedRange = {
  readonly sessionId: string;
  readonly range: PublishedSessionRecord["ranges"][number];
};

// The chosen ranges ordered by their candidates' full ancestry, or undefined
// when history cannot establish that order.
async function inHistoryOrder(
  ranges: readonly OwnedRange[],
  call: GitCall,
): Promise<OwnedRange[] | undefined> {
  const ordered: OwnedRange[] = [];
  for (const owned of ranges) {
    const { candidate } = owned.range;
    let at = ordered.length;
    for (const [index, earlier] of ordered.entries()) {
      if (await checkAncestry(candidate, earlier.range.candidate, call)) {
        at = index;
        break;
      }
      if (!(await checkAncestry(earlier.range.candidate, candidate, call)))
        return undefined;
    }
    ordered.splice(at, 0, owned);
  }
  return ordered;
}

async function combination(
  source: PublishedSessionSource,
  records: readonly PublishedSessionRecord[],
  signal: AbortSignal,
): Promise<Combination> {
  if (directoryState(source.repository).kind !== "available")
    return { missing: "repository" };
  const call = retainedObjectsCall(source.repository, signal);
  let ordered;
  try {
    ordered = await inHistoryOrder(
      records.flatMap(({ sessionId, ranges }) =>
        ranges.map((range) => ({ sessionId, range })),
      ),
      call,
    );
  } catch {
    signal.throwIfAborted();
    return { missing: "objects" };
  }
  const [first, ...later] = ordered ?? [];
  if (ordered === undefined || first === undefined)
    return { missing: "objects" };
  let tree = first.range.candidate;
  for (const { sessionId, range } of later) {
    const step = await restatedPoint(
      { baseline: range.base, tree: range.candidate },
      tree,
      call,
    );
    if (step === undefined) return { missing: "objects" };
    if (step.inseparable.size > 0)
      return {
        conflicted: sessionId,
        sessions: [...new Set(ordered.map((owned) => owned.sessionId))],
      };
    tree = step.tree;
  }
  return { baseline: first.range.base, tree };
}

const filesOf = (
  source: PublishedSessionSource,
  { baseline, tree }: { baseline: string; tree: string },
  signal: AbortSignal,
) =>
  changedFrom(baseline, tree, retainedObjectsCall(source.repository, signal));

// The net comparison of the chosen sessions, or why it cannot be shown.
export async function combinedSessionsReview(
  source: PublishedSessionSource,
  identity: string,
  sessions: readonly string[],
  now: Date,
  signal: AbortSignal,
): Promise<StoryReview> {
  const records = await chosenRecords(source, identity, sessions, now, signal);
  const combined = await combination(source, records, signal);
  if ("missing" in combined)
    return unreadPublishedChanges(combined.missing, "chosen sessions");
  if ("conflicted" in combined)
    return {
      kind: "landing-unavailable",
      comparison: "published-session",
      explanation: inseparableExplanation("A chosen session"),
      inseparable: {
        session: combined.conflicted,
        sessions: combined.sessions,
      },
    };
  let files;
  try {
    files = await filesOf(source, combined, signal);
  } catch {
    signal.throwIfAborted();
    return unreadPublishedChanges("changes", "chosen sessions");
  }
  const last = records[records.length - 1];
  const shared = records.some(({ ranges }) =>
    ranges.some(({ uncertainty }) => uncertainty === sharedCheckoutUncertainty),
  );
  return {
    kind: "published-session",
    session: {
      closedAt: last?.closedAt ?? now.toISOString(),
      story: identity,
      ...(shared && { shared: true }),
    },
    ...combined,
    files,
  };
}

// A file read of the chosen sessions: one session's recorded pairs, or
// `published` and the sessions reviewed `together` with it as their
// recomputed combination.
export function admitChosenSessionsFile(
  source: PublishedSessionSource,
  {
    published,
    together,
  }: {
    readonly published: string;
    readonly together?: readonly string[] | undefined;
  },
  file: HistoricalReviewedFileFields,
  now: Date,
  signal: AbortSignal,
  expectedStory: string,
): Promise<AdmittedReviewedFile> {
  return together === undefined
    ? admitPublishedSessionFile(
        source,
        published,
        file,
        now,
        signal,
        expectedStory,
      )
    : admitCombinedSessionsFile(
        source,
        [published, ...together],
        file,
        now,
        signal,
        expectedStory,
      );
}

// A file read admits only a path of the chosen sessions' recomputed
// combination.
async function admitCombinedSessionsFile(
  source: PublishedSessionSource,
  sessions: readonly string[],
  file: HistoricalReviewedFileFields,
  now: Date,
  signal: AbortSignal,
  expectedStory: string,
): Promise<AdmittedReviewedFile> {
  const bound = admissionBound(signal);
  const records = await chosenRecords(
    source,
    expectedStory,
    sessions,
    now,
    signal,
  );
  const combined = await combination(source, records, bound);
  const admitted =
    "tree" in combined &&
    combined.baseline === file.baseline &&
    combined.tree === file.tree &&
    belongsOnRetainedPair(
      await filesOf(source, combined, bound).catch(() => []),
      file,
    );
  throwIfRequestAborted(signal);
  if (!admitted)
    throw new RefusedRequest(
      409,
      "The file or comparison does not belong to these sessions' published changes.",
    );
  return { repository: source.repository, ...file };
}
