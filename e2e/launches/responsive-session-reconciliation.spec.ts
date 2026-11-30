// Real installed starts publish to the bare origin. A fully read accepted
// snapshot or descendant restores actions after native startup settles; older
// and unrelated ones keep protection, and reconciliation survives reload.

import { holdLaterTrunkTransfers } from "../../dashboard/test-support/laterTrunkTransfers.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  passTimeUntilAsked,
  passTimeUntilChecked,
  pausePageClock,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  givePageItsTurns,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { storyCardSessions } from "../../dashboard/test-support/dashboardPage.ts";
import { openSessionStartReason } from "../../dashboard/src/agentLaunch.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { publishMain } from "../../dashboard/test-support/committedOriginRepo.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { recoveryOf } from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  commitOn,
  expectProtected,
  openStories,
  openStory,
  test,
} from "../../dashboard/test-support/responsiveStart.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";

const openSessionDescription = new RegExp(
  openSessionStartReason.replace(/[.]/g, "\\."),
);

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 60_000 });

const waiting = "Waiting for published story state";

test("a Take's older snapshot arriving late and an unrelated revision keep it protected; its accepted revision, fully read, returns the Taken actions while the session works", async ({
  page,
  dashboard,
  origin,
}) => {
  // Several published reads follow one launch. The file's launch budget is
  // 60s, and the default 30s test budget ended this journey on CI.
  test.setTimeout(60_000);
  const reads = collectAuthenticatedReads(page);
  const before = (await origin.originGit("rev-parse", "main")).trim();
  const push = origin.holdPushes();
  dashboard.claudeScenario("held");
  await pausePageClock(page);
  expectServedHomesReach(dashboard.github, defaultRepository, before);
  const { published, story, takenStory } = await openStory(page, origin);
  const transfer = holdLaterTrunkTransfers(dashboard.home, defaultRepository);

  await story.getByRole("button", { name: "Start execution" }).click();
  const acceptance = nextAcceptedAttemptId(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Start", exact: true })
    .click();
  const attemptId = await acceptance;
  await expect.poll(() => push.isHeld(), { timeout: 30_000 }).toBe(true);

  // A check asked before the Take is published answers after it settles,
  // with the revision before it; the settling's fresh read waits at Git.
  // Claude is released with the push so launch settles meanwhile.
  await passTimeUntilAsked(page);
  push.release();
  dashboard.releaseHeldClaude();
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.publication, {
      timeout: 30_000,
    })
    .toMatchObject({ kind: "published" });
  const accepted = (await origin.originGit("rev-parse", "main")).trim();
  expectServedHomesReach(dashboard.github, published.repository, accepted);
  expect((await attempts(dashboard))[0]?.publication).toEqual({
    kind: "published",
    revision: accepted,
  });
  expect((await settledOutcome(dashboard, attemptId)).kind).toBe("launched");
  await givePageItsTurns(page);
  await expect(storyCardSessions(story)).toHaveCount(1);
  await expect(story).toContainText(waiting);
  await expectProtected(story);
  await transfer.untilHeld();

  transfer.releaseAt(before);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${before.slice(0, 7)}`,
  );
  await expect(story).toContainText(waiting);
  await expectProtected(story);
  await expect(takenStory).toHaveCount(0);
  transfer.release();

  // A failed check at the unrelated revision is asked again after reload.
  const unrelated = await commitOn(origin, before);
  publishMain(origin.origin, unrelated);
  expectServedHomesReach(dashboard.github, published.repository, unrelated);
  const failure = `Local Git could not read whether ${unrelated} contains ${accepted} from the Review repository.`;
  const check = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("contains") === accepted && query.get("revision") === unrelated,
    [],
  );
  check.failWith({ error: failure }, { persistent: true });
  await passTimeUntilChecked(page);
  await expect(story).toContainText(failure);
  await expectProtected(story);
  check.release();
  await reloadUntilRead(page);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${unrelated.slice(0, 7)}`,
  );
  await expect(story).not.toContainText(failure);
  await expect(story).toContainText(waiting);
  await expectProtected(story);

  // The accepted revision moves the story to Taken; its actions wait for
  // every fact of the snapshot.
  const seed = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("revision") === accepted &&
      query.get("path") === ".planning/seeds/A.md",
    [],
  );
  publishMain(origin.origin, accepted);
  expectServedHomesReach(dashboard.github, published.repository, accepted);
  await passTimeUntilChecked(page);
  await expect(takenStory).toBeVisible();
  await expect(story).toHaveCount(0);
  // Profiles now arrive independently; their known assignment still cannot
  // reconcile a snapshot whose canonical preparation remains unread.
  await expect(credit(credit(takenStory).owner).line).toContainText(
    "Claude Code",
  );
  await expect(takenStory).toContainText(waiting);
  await expectProtected(takenStory);
  seed.release();
  await expect(takenStory).not.toContainText(waiting);
  await expect(
    takenStory.getByRole("button", { name: "Inspect story" }),
  ).toBeEnabled();

  const descendant = await commitOn(origin, accepted);
  publishMain(origin.origin, descendant);
  expectServedHomesReach(dashboard.github, published.repository, descendant);
  await passTimeUntilChecked(page);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${descendant.slice(0, 7)}`,
  );
  await expect(
    takenStory.getByRole("button", { name: "Inspect story" }),
  ).toBeEnabled();
  const questions = () => reads.filter((url) => url.includes("&contains="));
  const firstChecks = questions();
  expect(firstChecks.map((url) => new URL(url).search)).toEqual(
    [before, unrelated, unrelated].map(
      (shown) => `?source=open-dough&revision=${shown}&contains=${accepted}`,
    ),
  );

  // Reconciled attempts stay reconciled across reload.
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.reconciledAt)
    .toBeDefined();
  await reloadUntilRead(page);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${descendant.slice(0, 7)}`,
  );
  await expect(storyCardSessions(takenStory)).toHaveCount(1);
  await expect(
    takenStory.getByRole("button", { name: "Inspect story" }),
  ).toBeEnabled();
  await expect(takenStory).not.toContainText(waiting);
  await expect(recoveryOf(page)).toHaveCount(0);
  expect(questions()).toEqual(firstChecks);
  expect(published.compares).toEqual([]);
  expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
});

test("a refinement's announcement, read before its session settles, keeps the story protected until it does, then holds Starts for the open session while it works", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("held");
  await pausePageClock(page);
  const reads = collectAuthenticatedReads(page);
  const before = (await origin.originGit("rev-parse", "main")).trim();
  expectServedHomesReach(dashboard.github, defaultRepository, before);
  const { published, story } = await openStories(page, origin);

  await story.getByRole("button", { name: "Start refinement" }).click();
  const acceptance = nextAcceptedAttemptId(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Start", exact: true })
    .click();
  const attemptId = await acceptance;
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.publication.kind, {
      timeout: 30_000,
    })
    .toBe("published");
  const accepted = (await origin.originGit("rev-parse", "main")).trim();

  // The announcement is read while the session is still starting.
  expectServedHomesReach(dashboard.github, published.repository, accepted);
  await passTimeUntilChecked(page);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${accepted.slice(0, 7)}`,
  );
  await expect(credit(story).preparing).toBeVisible();
  await expect(story).toContainText("Local startup in progress");
  await expectProtected(story);

  dashboard.releaseHeldClaude();
  expect((await settledOutcome(dashboard, attemptId)).kind).toBe("launched");
  await givePageItsTurns(page);
  await expect(storyCardSessions(story)).toHaveCount(1);
  await expect(story).not.toContainText("Local startup in progress");
  await expect(story).not.toContainText(waiting);
  const startRefinement = story.getByRole("button", {
    name: "Start refinement",
  });
  const startExecution = story.getByRole("button", {
    name: "Start execution",
  });
  await expect(startRefinement).toBeDisabled();
  await expect(startExecution).toBeDisabled();
  await expect(startRefinement).toHaveAccessibleDescription(
    openSessionDescription,
  );
  await expect(startExecution).toHaveAccessibleDescription(
    openSessionDescription,
  );
  await expect(
    story.getByRole("button", { name: "Inspect story" }),
  ).toBeEnabled();
  expect(reads.filter((url) => url.includes("&contains="))).toEqual([]);
  expect(published.compares).toEqual([]);
});
