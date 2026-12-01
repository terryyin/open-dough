// The adapter's read of where a published session record lives: the
// project's Review repository at its confirmed trunk. An open whose record
// the last confirmation already holds reads it with no remote request; an
// open that needs a sync asks the project's shared check within its deadline
// and names a failed check that leaves the record absent. A file read never
// syncs; a launch admission asks the shared check afresh. Before any
// confirmation the Review sync's fetched target stands in.
import { sessionRecordPathBeside } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import { runGit, type GitCall } from "./gitRunner.ts";
import {
  unknownSession,
  type PublishedSessionSource,
} from "./publishedSessionReview.ts";
import { ReviewSyncFailed, reviewRepositoryPath } from "./reviewRepository.ts";
import { admissionBound } from "./storyReviewAdmissionBound.ts";
import {
  lastConfirmedTrunk,
  type ReviewTrunk,
  type ReviewTrunkReader,
} from "./storyReviewConfirmedTrunk.ts";

// The open's local reads each get `admission`; its sync asks `trunk` under
// the request.
type PublishedSessionSourceBounds = {
  readonly admission: () => AbortSignal;
  readonly request: AbortSignal;
  readonly trunk: ReviewTrunkReader;
};

// Bounds under an optional `request`: `trunk` answers under the request
// alone, so a launch's shared check ends only at its own sync deadline and
// falls back to the last confirmation; each read after it takes a fresh
// admission bound.
export const admissionBounds = (
  trunk: ReviewTrunkReader,
  request?: AbortSignal,
): PublishedSessionSourceBounds => ({
  trunk,
  request: request ?? new AbortController().signal,
  admission: () => admissionBound(request),
});

async function commitOf(
  published: string,
  call: GitCall,
): Promise<string | undefined> {
  try {
    return (
      await runGit(["rev-parse", "--verify", `${published}^{commit}`], call)
    ).stdout.trim();
  } catch {
    return undefined;
  }
}

async function recordPresentAt(
  backlogPath: string,
  revision: string,
  sessionId: string,
  call: GitCall,
): Promise<boolean> {
  const path = sessionRecordPathBeside(backlogPath, sessionId);
  try {
    await runGit(["cat-file", "-e", `${revision}:${path}`], call);
    return true;
  } catch {
    return false;
  }
}

const admissionCall = (source: PublishedSource, signal: AbortSignal) => ({
  cwd: reviewRepositoryPath(source),
  signal,
  maxBuffer: 1024 * 1024,
});

// A trunk's commit and whether it holds the session's record.
async function recordAt(
  source: PublishedSource,
  trunk: ReviewTrunk,
  sessionId: string,
  admission: AbortSignal,
): Promise<{ revision?: string; recorded: boolean }> {
  const call = admissionCall(source, admission);
  const revision = await commitOf(trunk.published, call);
  if (revision === undefined) return { recorded: false };
  const recorded = await recordPresentAt(
    source.backlogPath,
    revision,
    sessionId,
    call,
  );
  return { revision, recorded };
}

// The source at a confirmed revision; a project never synced holds no session.
const sourceAt = (
  source: PublishedSource,
  revision: string | undefined,
): PublishedSessionSource => {
  if (revision === undefined) throw unknownSession();
  return {
    repository: reviewRepositoryPath(source),
    revision,
    backlogPath: source.backlogPath,
  };
};

// The source at the trunk `trunk` answers. A file read passes the last
// confirmed trunk, with no remote request: it admits against the record the
// open that showed it already confirmed, and the record's reader refuses a
// session absent from it. A launch admission asks the shared check whether
// origin still publishes the record.
export async function publishedSessionSourceAt(
  source: PublishedSource,
  bounds: PublishedSessionSourceBounds,
): Promise<PublishedSessionSource> {
  const { published } = await bounds.trunk(source, bounds.request);
  // Give the answered trunk its read budget after the check settles.
  return sourceAt(
    source,
    await commitOf(published, admissionCall(source, bounds.admission())),
  );
}

// Throws ReviewSyncFailed when the shared check failed and the last
// confirmed trunk still lacks the record, or the project never synced.
export async function openedPublishedSessionSource(
  source: PublishedSource,
  sessionId: string,
  bounds: PublishedSessionSourceBounds,
): Promise<PublishedSessionSource> {
  const last = await recordAt(
    source,
    await lastConfirmedTrunk(source, bounds.request),
    sessionId,
    bounds.admission(),
  );
  if (last.recorded) return sourceAt(source, last.revision);

  const trunk = await bounds.trunk(source, bounds.request);
  // Give the answered trunk its read budget after the check settles.
  const checked = await recordAt(source, trunk, sessionId, bounds.admission());
  if (trunk.syncFailure !== undefined && !checked.recorded)
    throw new ReviewSyncFailed(trunk.syncFailure);
  return sourceAt(source, checked.revision);
}
