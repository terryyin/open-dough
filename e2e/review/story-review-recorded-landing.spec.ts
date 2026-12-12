// The installed start, integration and retirement commands run against real
// Git repositories. Only native Codex transport and GitHub are substituted.
import { realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  test,
  expect,
} from "../../dashboard/test-support/support/codexStart.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { browserLocaleString } from "../../dashboard/test-support/browserLocale.ts";
import { openDoneStoryCard } from "../../dashboard/test-support/doneStoryReviewPage.ts";
import {
  expectFileProofShown,
  openFileProof,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  readLandedReview,
  waitForLandedReview,
  waitForLandingProofRequest,
} from "../../dashboard/test-support/support/completedReviewRequests.ts";
import { openIntentReviewChanges } from "../../dashboard/test-support/reviewChangesPage.ts";
import { remoteRequestRecordingGit } from "../../dashboard/test-support/support/remoteRequestRecordingGit.ts";
import { fixtureReviewRepository } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { claimedRecord } from "../../dashboard/test-support/support/storyBranchIntegration.ts";
import { landedStoryBranch } from "../../dashboard/test-support/support/storyBranchLandedReview.ts";
import { retiredWithRecordedSession } from "../../dashboard/test-support/support/storyBranchRecordedLanding.ts";

const recording = remoteRequestRecordingGit(
  path.join(
    realpathSync(tmpdir()),
    `dough-recorded-landing-git-${String(process.pid)}`,
  ),
);
test.use({ pathPrefix: [recording.bin] });

// One second with no new recorded remote request, so a check already in
// flight is part of the baseline rather than the next file switch.
async function requestsAfterObservationSettles(
  read: () => readonly unknown[],
): Promise<number> {
  let last = read().length;
  let quietSince = Date.now();
  await expect
    .poll(
      () => {
        const next = read().length;
        if (next !== last) {
          last = next;
          quietSince = Date.now();
        }
        return Date.now() - quietSince >= 1_000;
      },
      { timeout: 5_000, intervals: [100] },
    )
    .toBe(true);
  return read().length;
}

test("a Story Branch landing opens its exact pair before and after retirement and switches files without a remote request", async ({
  page,
  request,
  dashboard,
  origin,
  codexProtocol,
}) => {
  // Two installed native launches and trunk integration precede the review.
  test.setTimeout(90_000);
  if (codexProtocol === undefined) throw new Error("No native fixture");
  const landing = await landedStoryBranch(dashboard, origin, codexProtocol);
  const { refinement, story, accepted, record } = landing;
  const base = story.trunkTip;
  const run = story.reporting.reference;
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: accepted,
    repository: "terryyin/open-dough",
    follows: true,
  });
  const card = await openDoneStoryCard(page, "Story A");

  await test.step("The Done story offers both exact landing ranges beside its integrated workspace", async () => {
    const review = await openIntentReviewChanges(page, card);
    expect(review.answer.kind).toBe("published");
    expect(review.answer.selectedRun).toBeUndefined();
    await review.comparison.expectChosen("Whole story");
    expect(Date.parse(record.launchedAt)).toBeGreaterThan(
      Date.parse(refinement.record.launchedAt),
    );
    expect(review.answer.runs).toEqual([
      {
        key: run,
        workflow: "execution",
        launchedAt: record.launchedAt,
        remote: "origin",
        target: "main",
        comparison: { base, revision: accepted },
      },
      {
        key: refinement.key,
        workflow: "refinement",
        launchedAt: refinement.record.launchedAt,
        remote: "origin",
        target: "main",
        comparison: {
          base: refinement.receipt.base,
          revision: refinement.receipt.revision,
        },
      },
    ]);
    await review.landedRun.expectOffered();
    await review.landedRun.expectNotShown();
    await review.landedRun.chooseLatest();
    await review.landedRun.expectChosen(run, [
      `Execution — ${await browserLocaleString(page, record.launchedAt)} — ${accepted.slice(0, 8)}`,
      `Refinement — ${await browserLocaleString(page, refinement.record.launchedAt)} — ${refinement.receipt.revision.slice(0, 8)}`,
    ]);
    await review.landedRun.expectShown(accepted);
    await review.backToBoard();
  });

  await test.step("The workspace retires and trunk advances with the durable landing record", () =>
    retiredWithRecordedSession(origin, landing));
  await test.step("The published session names the original landing without a local launch time", async () => {
    const named = await readLandedReview(request, dashboard, run);
    if (named.kind !== "landed") throw new Error("No published landing");
    expect(named.landing.launchedAt).toBeUndefined();
    expect(named.landing).toMatchObject({ base, revision: accepted });
  });

  const review = await test.step("Open Review changes after retirement", () =>
    openIntentReviewChanges(page, card));
  await test.step("The review still opens on Published completion", async () => {
    expect(review.answer.kind).toBe("published");
    await review.comparison.expectChosen("Whole story");
  });
  const proof = waitForLandingProofRequest(
    page,
    queuedIdentity,
    base,
    accepted,
  );
  const selected = await test.step("Choose the latest landed run", async () => {
    const answer = waitForLandedReview(page, run);
    await review.landedRun.chooseLatest();
    return answer;
  });
  await test.step("The selected review names the exact accepted pair, execution and publication target", () => {
    expect(selected).toMatchObject({
      kind: "landed",
      baseline: base,
      tree: accepted,
      selectedRun: run,
      landing: {
        base,
        revision: accepted,
        reference: run,
        identity: queuedIdentity,
        workflow: "execution",
        remote: "origin",
        target: "refs/heads/main",
      },
    });
  });
  const files =
    await test.step("The review lists the delivered paths and their line counts", () => {
      if (selected.kind !== "landed") throw new Error("No landed review");
      expect(selected.files.map((file) => file.path)).toEqual(
        landing.delivered,
      );
      expect(selected.files).toEqual(
        expect.arrayContaining([
          { kind: "added", path: "story.txt", lines: { added: 1, removed: 0 } },
          {
            kind: "modified",
            path: "shared.txt",
            lines: { added: 1, removed: 1 },
          },
        ]),
      );
      return selected.files;
    });
  await test.step("Story A offers the execution and refinement and identifies the delivered range", async () => {
    expect(review.answer.runs?.map((choice) => choice.key)).toEqual([
      run,
      refinement.key,
    ]);
    await review.expectStory("Story A");
    await review.landedRun.expectShown(
      "Execution delivered to origin/main.",
      `From ${base} to ${accepted}.`,
    );
  });

  const repository = fixtureReviewRepository(realpathSync(origin.machine));
  const requests = () =>
    recording.requests().filter((request) => request.directory === repository);
  const synced = requests().length;
  expect(synced).toBeGreaterThan(0);
  await test.step("The file list and shared file's diff exclude changes delivered only by trunk", async () => {
    await review.files.expectNotShown("Added trunk-only.txt");
    await review.files.expectNotShown("Added merged-trunk-only.txt");
    await review.files.choose("Modified shared.txt");
    await review.diffs.expectChangedLines("Modified shared.txt", {
      removed: ["-line 1"],
      added: ["+the story's line"],
    });
    await review.diffs.expectLacks(
      "Modified shared.txt",
      "trunk's line",
      "trunk's earlier line",
    );
  });
  await test.step("Switching to the added story file shows its published diff without a remote request", async () => {
    // The count above includes opening the shared file. A revision observation
    // can record one remote request during that read; it is not this switch.
    const beforeSwitch = await requestsAfterObservationSettles(requests);
    await review.files.choose("Added story.txt");
    await review.diffs.expectChangedLines("Added story.txt", {
      removed: [],
      added: ["+story.txt"],
    });
    expect(requests()).toHaveLength(beforeSwitch);
  });

  await test.step("Proof requests the accepted landing pair and becomes visible", async () => {
    await openFileProof(page);
    await proof;
    await expectFileProofShown(page);
  });

  await test.step("Refresh keeps the exact landing and its files after trunk advances", async () => {
    const answer = waitForLandedReview(page, run);
    await review.refresh();
    expect(await answer).toMatchObject({
      kind: "landed",
      baseline: base,
      tree: accepted,
      selectedRun: run,
      files,
    });
    await review.expectFeedback(
      `Review refreshed: ${files.length} changed files in the accepted landing comparison.`,
    );
    expect(published.revision).not.toBe(accepted);
    await review.landedRun.expectShown(`From ${base} to ${accepted}.`);
    await review.files.expectNotShown("Added later.txt");
  });
  await test.step("Reviewing the landing left the recorded comparison intact", async () => {
    expect((await claimedRecord(dashboard)).landing).toEqual(record.landing);
  });
});
