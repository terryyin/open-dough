// Slice 7–8: published preparation, readiness, and inspectable slice progress.
// Declared revisions record preparation through the production encoder and
// are served as exact revision bytes at the GitHub HTTP boundary — not a
// display fixture. A later plan-only commit records two of five slices done
// with accepted proof in plan text; the shared reader interprets that outcome.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import {
  collectAuthenticatedReads,
  profileListingsAt,
  readsAtRevision,
} from "../../dashboard/test-support/support/historicalCreditReads.ts";
import {
  chooseProject,
  shortRevision,
  expectMembership,
  expectOwnersNotRecorded,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  hideDetail,
  inspectedDetail,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { expectBadges } from "../../dashboard/test-support/storyCardFacts.ts";
import {
  expectPlanlessDetailAbsentPlan,
  expectReadyDetailTwoCompleteAfterPublish,
  expectReadyDetailZeroComplete,
} from "../../dashboard/test-support/storyReadinessDetail.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  commitPaths,
  writePlanning,
} from "../../dashboard/test-support/storyReadinessCli.ts";
import {
  planReadyPath,
  planReadyTwoDoneBody,
} from "../../dashboard/test-support/storyReadinessPlans.ts";
import {
  buildDoughnutReadinessRepo,
  editSeedWithoutPublishing,
  externalPlan,
  legacy,
  malformed,
  plannedBlocked,
  plannedReady,
  openDoughReadinessPublished,
  planless,
  readinessRepo,
  unrefined,
} from "../../dashboard/test-support/storyReadinessFixture.ts";
import {
  expectAgreeingFragment,
  expectQueuedPlanStoryCardAndDetail,
  expectPlanKeyboardDestination,
} from "../../dashboard/test-support/queuedPlanNavigation.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import { restMembershipAsked } from "../../dashboard/test-support/originObservation.ts";

const openDoughRepository = "terryyin/open-dough";
const doughnutRepository = "nerds-odd-e/doughnut";

test("story readiness shows labeled preparation on backlog cards from committed Git bytes", async ({
  page,
  afterGitHubStops,
}) => {
  const openDough = await readinessRepo(
    afterGitHubStops,
    makeMe.aRepository
      .withRevision(
        "Publish readiness fixture",
        openDoughReadinessPublished(true),
      )
      .please(),
  );
  editSeedWithoutPublishing(openDough.directory);
  const doughnut = await buildDoughnutReadinessRepo(afterGitHubStops);

  const openDoughOrigin = await publishCommittedOrigin(page, {
    repoDir: openDough.directory,
    revision: openDough.revision,
    repository: openDoughRepository,
  });
  const reads = collectAuthenticatedReads(page);
  const pathsAt = (revision: string) =>
    readsAtRevision(reads, revision).flatMap((url) => {
      const query = new URL(url).searchParams;
      const path = query.get("path");
      return path !== null && !query.has("committed") ? [path] : [];
    });
  const seed = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("revision") === openDough.revision &&
      query.get("path") === ".planning/seeds/SEED-075-readiness.md" &&
      !query.has("committed"),
    [],
  );
  const doughnutOrigin = await publishCommittedOrigin(page, {
    repoDir: doughnut.directory,
    revision: doughnut.revision,
    repository: doughnutRepository,
  });

  await page.goto("/");
  const { backlog, taken, readRevision } = parts(page);
  const readyCard = storyCard(taken, plannedReady.title);

  await test.step("membership and order arrive before inventing not-refined", async () => {
    await expectMembership(page, {
      taken: [plannedReady.title],
      backlog: [unrefined.title, plannedBlocked.title],
    });
    await expect(page.getByText("Reading preparation…").first()).toBeVisible();
    await expect(page.locator(".story-card .badge-not-refined")).toHaveCount(0);
    await expect(
      page.getByText("Unpushed local edit that must stay invisible"),
    ).toHaveCount(0);
    seed.release();
  });

  await test.step("labeled colors and independent facts from one pinned revision", async () => {
    await expectBadges(readyCard, {
      shown: ["Slice planned", "Ready for execution"],
    });
    await expectBadges(storyCard(backlog, unrefined.title), {
      shown: ["Not refined"],
    });
    await expectBadges(storyCard(backlog, plannedBlocked.title), {
      shown: ["Slice planned", "Not ready"],
      absent: ["Ready for execution"],
    });

    await expect(readRevision).toContainText(shortRevision(openDough.revision));
    await expectOwnersNotRecorded(page);
    await expect(
      page.getByText("Unpushed local edit that must stay invisible"),
    ).toHaveCount(0);
  });

  await expectQueuedPlanStoryCardAndDetail(
    backlog,
    openDoughRepository,
    openDough,
    () => pathsAt(openDough.revision).length,
  );
  await expectAgreeingFragment(taken, openDoughRepository, openDough.revision);

  await test.step("three stories sharing one seed and two plans ask once for each canonical source", () => {
    expect(restMembershipAsked(openDoughOrigin.requests)).toEqual([]);
    expect(pathsAt(openDough.revision).sort()).toEqual([
      ".planning/seeds/SEED-075-readiness.md",
      ".planning/slice-plans/075-blocked/PLAN.md",
      ".planning/slice-plans/075-ready/PLAN.md",
    ]);
    expect(profileListingsAt(reads, openDough.revision)).toHaveLength(1);
  });

  await test.step("opening already-loaded preparation facts and identity costs no extra read", async () => {
    // The scan view keeps the badges; what they summarize, and the story's
    // full identity, are inspected detail.
    await expect(readyCard.getByText("Approach:")).toHaveCount(0);
    await expect(readyCard).not.toContainText(plannedReady.identity);
    const before = pathsAt(openDough.revision).length;
    const detail = await inspectedDetail(readyCard);
    await expect(detail.getByText("Approach:")).toContainText("Slice planned");
    await expect(detail.getByText("Assessment:")).toHaveText(
      "Assessment: Ready",
    );
    await expect(detail.locator(".record-identity")).toHaveText(
      plannedReady.identity,
    );
    expect(pathsAt(openDough.revision)).toHaveLength(before);
    await hideDetail(readyCard);
  });

  await test.step("inspecting Taken detail shows purpose and zero of five slices recorded complete without extra reads", async () => {
    await expectReadyDetailZeroComplete(
      taken,
      () => pathsAt(openDough.revision).length,
    );
  });

  await test.step("after publishing two done slices with accepted proof, a reload shows two of five", async () => {
    // Only the plan path is committed, so the unpushed seed edit stays
    // unpublished.
    writePlanning(openDough.directory, planReadyPath, planReadyTwoDoneBody);
    const twoSlicesDone = commitPaths(
      openDough.directory,
      [`.planning/${planReadyPath}`],
      "Record two of five slices done with accepted proof",
    );
    await expectReadyDetailTwoCompleteAfterPublish(
      page,
      taken,
      openDough,
      openDoughOrigin,
      twoSlicesDone,
    );
  });

  await test.step("Doughnut shows planless ready and legacy not recorded", async () => {
    await chooseProject(page, "Doughnut");
    await expectMembership(page, {
      taken: [],
      backlog: [
        planless.title,
        legacy.title,
        malformed.title,
        externalPlan.title,
      ],
    });
    await expect(readRevision).toContainText(shortRevision(doughnut.revision));

    await expectBadges(storyCard(backlog, planless.title), {
      shown: ["Refined", "Planless", "Ready for execution"],
    });
    await expectBadges(storyCard(backlog, legacy.title), {
      shown: ["Not recorded"],
      absent: ["Not refined"],
    });

    await expectPlanlessDetailAbsentPlan(backlog);

    // The project setting file is read last, with the agent profiles, which
    // no card here shows as reading.
    await untilPageReadsAnswered(page);
    expect(restMembershipAsked(doughnutOrigin.requests)).toEqual([]);
    // Planless, legacy, malformed and external seeds, each at the verified trunk.
    expect(pathsAt(doughnut.revision)).toHaveLength(4);
    expect(profileListingsAt(reads, doughnut.revision)).toHaveLength(1);
  });
  await chooseProject(page, "Open Dough");
  // Preparation may arrive before profiles. The no-extra-read check below
  // starts after that unrelated group has answered too.
  await expect(credit(readyCard).owner).toHaveText("Owner not recorded");
  await expectQueuedPlanStoryCardAndDetail(
    backlog,
    openDoughRepository,
    openDough,
    () => pathsAt(openDough.revision).length,
  );
  await expectPlanKeyboardDestination(page, backlog, openDough);
});
