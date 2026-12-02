import { renameSync } from "node:fs";
import { expect } from "vitest";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import type { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { storyReview } from "../../server/storyReview.ts";
import { reviewedFileDiff } from "../../server/storyReviewFileResponse.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import type { StartRepository } from "../../test-support/support/startOriginPreparation.ts";
import { publishedTakenBranchWithFile } from "../../test-support/support/takenBranchContributionHistory.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  commitStoryFile,
  publishBranch,
  takenStoryReader,
} from "../support/takenStoryReader.ts";

const compared = "src/a.ts";
export const publishedStoryHistory = () =>
  publishedTakenBranchWithFile(compared, "first\n");

// A Taken story whose published branch a Taken Review opens and whose
// compared file it reads, with origin movable away and back.
export async function publishedStory(
  history: StartRepository = publishedStoryHistory().please(),
) {
  const reader = await takenStoryReader(history);
  const head = reader.revisions["first story file"];
  if (head === undefined) throw new Error("Missing first story file revision");
  // Publishes the branch's next commit of the compared file.
  const advance = (text: string) => {
    const head = commitStoryFile(reader.writer, compared, text);
    publishBranch(reader.writer);
    return head;
  };
  const open = (
    syncDeadline?: ReviewSyncDeadline,
    refresh = new ProjectRefresh(),
  ) =>
    storyReview(
      { read: { subject: reader.subject, taken: true } },
      reader.signal,
      { refresh, syncDeadline },
    );
  // When the shared origin check last confirmed the trunk.
  const confirmedAt = async () =>
    (
      await boardConfirmation(
        reader.reviewRepository(),
        knownSource(reader.subject.source).ref,
      )
    )?.confirmedAt;
  const moveOrigin = () => {
    renameSync(reader.origin, `${reader.origin}-moved`);
  };
  const restoreOrigin = () => {
    renameSync(`${reader.origin}-moved`, reader.origin);
  };
  // The file the open's comparison names, read with no remote request.
  const readFile = async (opened: Awaited<ReturnType<typeof open>>) => {
    if (opened.kind !== "published-taken") throw new Error("Not shown");
    const recording = stubRemoteRequestRecording(reader.home);
    const diff = await reviewedFileDiff(
      {
        read: {
          subject: reader.subject,
          publishedHead: opened.head,
          baseline: opened.baseline,
          tree: opened.tree,
          path: compared,
        },
      },
      reader.signal,
    );
    expect(recording.requests()).toEqual([]);
    return diff;
  };
  return {
    ...reader,
    head,
    advance,
    open,
    readFile,
    confirmedAt,
    moveOrigin,
    restoreOrigin,
  };
}
