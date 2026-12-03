// An explicit historical session review: the project and UUID bind to the
// record its session history recovers at the history's pin
// (`./publishedSessionHistory.ts`), and that record alone authorizes the
// comparison. The record's story, or its absence, is the association; the
// selected recorded range is read through the one comparison current session
// reviews answer (`recordedRangeReview` in `./publishedSessionReview.ts`).
import { isSessionId } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { HistoricalSessionReviewRead } from "../src/storyReviewRead.ts";
import type { StoryReview } from "../src/storyReviewContract.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { recoveredSessionRecord } from "./publishedSessionHistory.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import { knownSource } from "./sessionAdmission.ts";
import {
  recordedRangeReview,
  unknownSession,
  unreadPublishedChanges,
} from "./publishedSessionReview.ts";

// The endpoint's historical read of a configured project's Review repository,
// at the time of the request.
export async function recoveredSessionReview(
  { source, recovered, pin, run }: HistoricalSessionReviewRead,
  signal: AbortSignal,
): Promise<StoryReview> {
  if (!isSessionId(recovered))
    throw new RefusedRequest(400, "The review session is malformed.");
  const project = knownSource(source);
  const repository = reviewRepositoryPath(project);
  let record;
  try {
    record = await recoveredSessionRecord(
      { repository, backlogPath: project.backlogPath },
      pin,
      recovered,
      { signal, now: new Date() },
    );
  } catch {
    signal.throwIfAborted();
    return unreadPublishedChanges("objects");
  }
  if (record === undefined) throw unknownSession();
  return recordedRangeReview(repository, record, run, signal);
}
