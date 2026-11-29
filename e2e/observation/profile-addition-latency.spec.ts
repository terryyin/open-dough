// One read asks each agent profile's addition once, for both its human's
// credit and, for a Taken profile, its Take's slice clock. A slow or stalled
// addition walk delays or leaves a gap in only its own profile's details,
// never another card's or the snapshot's read. The fake GitHub only publishes
// the slice clock records (sliceClockRecords.ts) and each profile's history,
// holding one addition commit's answer; the page clock is paused, and the
// local read boundary and the page decide everything shown.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import type { Page } from "@playwright/test";
import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  expectPublishedRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  credit,
  detailHuman,
} from "../../dashboard/test-support/agentCredit.ts";
import { holdingAnswer } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import { pathChange } from "../../dashboard/test-support/pathHistoryAnswers.ts";
import { describedFiles } from "../../dashboard/test-support/describedRevisions.ts";
import type { GhRequest } from "../../dashboard/test-support/support/ghRequest.ts";
import {
  afterTake,
  clockedFacts,
  committedClockRecords,
  justTaken,
  opened,
  repository,
  stories,
  takes,
} from "../../dashboard/test-support/sliceClockRecords.ts";
import {
  credited,
  preparer,
} from "../../dashboard/test-support/agentAttributionRecords.ts";

// The slice clock records (sliceClockRecords.ts), where `credited` added the
// Taken work's profile, beside a queued story `preparer` prepares. GitHub
// answers one profile's addition commit only once `release` is called.
const takenAddition = {
  ...takes.Akiho,
  committer: credited,
  login: "terryyin",
};
const preparing = "Prepared beside the clocked work";
const preparation = pathChange(0x22, "added", preparer);

async function openedWithHeldAddition(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
  heldAgent: "Akiho" | "Kirara",
) {
  await pausePageClockAt(page, opened);
  const { published, additionOf } = await committedClockRecords(
    afterGitHubStops,
    {
      contents: describedFiles(
        clockedFacts({
          queued: [
            makeMe.aBacklogEntry
              .with({
                identity: "SEED-091#preparing",
                href: "seeds/SEED-091-clock.md#preparing",
                title: preparing,
              })
              .please(),
          ],
          agentProfiles: [
            makeMe.anAgentProfile
              .preparing({ name: "Kirara", identity: "SEED-091#preparing" })
              .please(),
          ],
        }),
      ),
      allocations: {
        Akiho: { addition: takenAddition },
        Kirara: { addition: preparation },
      },
    },
  );
  const isHeld = (request: GhRequest) =>
    request.kind === "commit" && request.sha === additionOf(heldAgent);
  const { answer, release } = holdingAnswer(published, isHeld);
  const github = githubFor(page);
  const revision = serveCommitted(page, repository, published, answer);
  await page.goto("/");
  await expectMembership(page, {
    taken: stories.map(({ title }) => title),
    backlog: [preparing],
  });
  // The held addition commit has reached GitHub through the local `gh`.
  await expect
    .poll(() => github.calls.some(({ request }) => isHeld(request)))
    .toBe(true);
  const { taken, backlog, problem } = parts(page);
  await expectPublishedRevision(page, revision);
  return {
    card: storyCard(taken, afterTake),
    otherTaken: storyCard(taken, justTaken),
    preparingCard: storyCard(backlog, preparing),
    problem,
    release,
  };
}

test("another profile's slow human credit never holds back a Taken card's slice clock, and fills in when its addition commit answers", async ({
  page,
  afterGitHubStops,
}) => {
  const { card, preparingCard, problem, release } =
    await openedWithHeldAddition(page, afterGitHubStops, "Kirara");

  await test.step("while the preparer's addition commit is held, the Taken card's clock and human are shown and the preparer is still being read", async () => {
    await expect(card).toContainText("Current slice started 12 min ago");
    await expect(await detailHuman(card)).toHaveText(
      `Human developer: ${credited}`,
    );
    await expect(await detailHuman(preparingCard)).toHaveText(
      "Reading human developer…",
    );
  });

  await test.step("the addition commit's answer names the preparer, and the clock stays", async () => {
    release();
    await expect(await detailHuman(preparingCard)).toHaveText(
      `Human developer: ${preparer}`,
    );
    await expect(card).toContainText("Current slice started 12 min ago");
    await expect(problem).toHaveCount(0);
  });
});

test("a Taken profile's slow addition leaves only its own card's clock and human reading, until both fill from that one addition", async ({
  page,
  afterGitHubStops,
}) => {
  const { card, otherTaken, problem, release } = await openedWithHeldAddition(
    page,
    afterGitHubStops,
    "Akiho",
  );

  await test.step("while the Take's addition commit is held, its card's clock and human are still being read, and another Taken card's clock is shown", async () => {
    await expect(otherTaken).toContainText("Current slice started 5 min ago");
    await expect(card).toContainText("Reading current slice time…");
    // Reading is detail-only: the scan view shows no warning meanwhile.
    await expect(credit(card).humanGap).toHaveCount(0);
    await expect(await detailHuman(card)).toHaveText(
      "Reading human developer…",
    );
  });

  await test.step("the addition commit's answer starts the clock and names the human", async () => {
    release();
    await expect(card).toContainText("Current slice started 12 min ago");
    await expect(await detailHuman(card)).toHaveText(
      `Human developer: ${credited}`,
    );
    await expect(problem).toHaveCount(0);
  });
});

test("a Taken profile's addition walk still unanswered at the wait bound is its clock's and its human's gap, with detail recovery scheduled", async ({
  page,
  afterGitHubStops,
}) => {
  const { card, otherTaken, problem } = await openedWithHeldAddition(
    page,
    afterGitHubStops,
    "Akiho",
  );
  await expect(otherTaken).toContainText("Current slice started 5 min ago");
  await page.clock.runFor(30_000);
  await expect(card).toContainText(
    "Current slice time unavailable: GitHub did not answer within 30 seconds while reading the last plan commit or the Take.",
  );
  // The scan view warns beside the developer before inspection; the detail
  // explains why.
  await expect(
    card.getByRole("button", { name: "Inspect story" }),
  ).toBeVisible();
  await expect(credit(card).humanGap).toHaveText("Human developer unknown");
  await expect(card).not.toContainText(
    "while reading the commit that added this agent profile",
  );
  await expect(await detailHuman(card)).toHaveText(
    "Human developer unknown. GitHub did not answer within 30 seconds while reading the commit that added this agent profile.",
  );
  await expect(credit(card).humanGap).toHaveText("Human developer unknown");
  await expect(otherTaken).toContainText("Current slice started 5 min ago");
  // Wait-bound unanswered addition is eligible detail recovery, not a
  // membership/core read failure that empties the snapshot.
  await expect(problem).toContainText("Reading unanswered detail again");
  await expect(problem).not.toContainText("so the read was given up");
});
