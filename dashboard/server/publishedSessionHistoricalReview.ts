// An explicit historical session review: the project and UUID bind to the
// record its session history recovers at the history's pin
// (`./publishedSessionHistory.ts`), and that record alone authorizes the
// comparison. The record's story, or its absence, is the association; the
// selected recorded range is read through the one comparison current session
// reviews answer (`recordedRangeReview` in `./publishedSessionReview.ts`).
import { isSessionId } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { HistoricalSessionFileRead } from "../src/reviewedFileRead.ts";
import type {
  HistoricalSessionReviewRead,
  HistoricalSessionScope,
} from "../src/storyReviewRead.ts";
import type { StoryReview } from "../src/storyReviewContract.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { recoveredSessionRecord } from "./publishedSessionHistory.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import { knownSource } from "./sessionAdmission.ts";
import type { AdmittedReviewedFile } from "./storyReviewHistoricalFileAdmission.ts";
import {
  admitRecordedFile,
  foreignSessionFile,
  recordedRangeReview,
  unknownSession,
  unreadPublishedChanges,
} from "./publishedSessionReview.ts";

// The record a historical read names, recovered at its pin from the
// configured project's Review repository; "unread" when that history cannot
// be read and undefined when it holds no such record.
async function recoveredRead(
  { source, recovered, pin }: HistoricalSessionScope,
  signal: AbortSignal,
) {
  if (!isSessionId(recovered))
    throw new RefusedRequest(400, "The review session is malformed.");
  const project = knownSource(source);
  const repository = reviewRepositoryPath(project);
  try {
    const record = await recoveredSessionRecord(
      { repository, backlogPath: project.backlogPath },
      pin,
      recovered,
      { signal, now: new Date() },
    );
    return { repository, record };
  } catch {
    signal.throwIfAborted();
    return { repository, record: "unread" as const };
  }
}

// The endpoint's historical read of a configured project's Review repository,
// at the time of the request.
export async function recoveredSessionReview(
  read: HistoricalSessionReviewRead,
  signal: AbortSignal,
): Promise<StoryReview> {
  const { repository, record } = await recoveredRead(read, signal);
  if (record === "unread") return unreadPublishedChanges("objects");
  if (record === undefined) throw unknownSession();
  return recordedRangeReview(repository, record, read.run, signal);
}

// A recovered session's file read admits through the one recorded-pair file
// rule current sessions use, at the history's pin with no fetch.
export async function admitRecoveredSessionFile(
  { source, recovered, pin, ...file }: HistoricalSessionFileRead,
  signal: AbortSignal,
): Promise<AdmittedReviewedFile> {
  const { repository, record } = await recoveredRead(
    { source, recovered, pin },
    signal,
  );
  if (record === undefined) throw unknownSession();
  if (record === "unread") throw foreignSessionFile();
  return admitRecordedFile(repository, record, file, signal);
}
