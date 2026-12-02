// A card's start eligibility: a Ready assessment waits on its dependency and
// becomes startable without any readiness write, in Backlog and in Taken.
import {
  queuedReadyRepository,
  queuedSeedWithDependencies,
  storyB,
  takenBacklog,
} from "../../Distribution/tests/support/queued-repository.mjs";
import {
  passTimeUntilChecked,
  pausePageClock,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import {
  collectAuthenticatedReads,
  readsAtRevision,
} from "../../dashboard/test-support/support/historicalCreditReads.ts";
import {
  shortRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  agreement,
  consumer,
  supplierB,
  recordDependency,
  publishDependencies,
} from "../../dashboard/test-support/storyDependencyFixture.ts";
import {
  publishOrigin,
  test,
} from "../../dashboard/test-support/support/startOriginTest.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  storyCard,
  storyStart,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  blockedByAnyDependency,
  expectBadges,
} from "../../dashboard/test-support/storyCardFacts.ts";

// Story A, reviewed Ready with its agreement to wait on Story B in place.
const waitingOnB = () =>
  queuedReadyRepository({
    files: {
      ".planning/seeds/A.md": queuedSeedWithDependencies(consumer, [
        agreement({ supplier: supplierB, state: "waiting" }),
      ]),
    },
  });

// The consumer's story-state record as published at `revision`.
async function storyStateRecord(origin: StartOrigin, revision: string) {
  const seed = await origin.originGit(
    "show",
    `${revision}:.planning/seeds/A.md`,
  );
  const [record] = /```json dough-story-state\n[^\n]*\n```/.exec(seed) ?? [];
  expect(record).toBeDefined();
  return record;
}

// Publishes Story B's satisfaction of the agreement, with the initially
// published `revision` as its evidence.
function satisfyB(origin: StartOrigin, revision: string) {
  recordDependency(origin, {
    supplier: supplierB,
    state: "satisfied",
    resolution: {
      revision,
      path: ".planning/seeds/B.md",
      summary: "Accepted supplier endpoint proof.",
    },
  });
  return publishDependencies(origin);
}

test.describe(() => {
  test.use({ originRepository: waitingOnB().please() });

  test("a ready story waits on its dependency and becomes startable once it is satisfied, with no readiness write", async ({
    page,
    origin,
    dashboard,
  }) => {
    const revision = await publishOrigin(page, origin);
    await pausePageClock(page);
    const reads = collectAuthenticatedReads(page);
    await openUntilRead(page);
    const card = storyCard(parts(page).backlog, consumer.title);
    const execution = await storyStart(card, "execution");
    await expectBadges(card, {
      shown: ["Blocked by 1 dependency"],
      absent: ["Ready for execution", "Not ready"],
    });
    await expect(execution).toBeDisabled();
    await expect(execution).toHaveAccessibleDescription(
      /1 blocking dependency/,
    );

    const satisfied = await satisfyB(origin, revision);
    await passTimeUntilChecked(page);
    await expect(parts(page).readRevision).toContainText(
      shortRevision(satisfied),
    );
    await expectBadges(card, {
      shown: ["Ready for execution"],
      absent: [blockedByAnyDependency, "Changed since readiness review"],
    });
    await expect(execution).toBeEnabled();
    await expect(card.locator(".dependency-start-reason")).toHaveCount(0);
    // Only the dependency state changed; readiness was not rerecorded.
    expect(await storyStateRecord(origin, satisfied)).toBe(
      await storyStateRecord(origin, revision),
    );
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
    const paths = readsAtRevision(reads, satisfied).map((url) =>
      new URL(url).searchParams.get("path"),
    );
    expect(paths).toContain(".planning/seeds/A.md");
  });
});

test.describe(() => {
  // Story A taken with its plan after its waiting review; Story B stays queued.
  test.use({
    originRepository: waitingOnB()
      .withRevision("taken", {
        message: "Take Story A",
        backlog: takenBacklog(consumer, [storyB]),
      })
      .please(),
  });

  test("a Taken card's green badge waits on its dependency like a Backlog card's", async ({
    page,
    origin,
  }) => {
    const revision = await publishOrigin(page, origin);
    await pausePageClock(page);
    await openUntilRead(page);
    const card = storyCard(parts(page).taken, consumer.title);
    await expectBadges(card, {
      shown: ["Blocked by 1 dependency"],
      absent: ["Ready for execution"],
    });

    const satisfied = await satisfyB(origin, revision);
    await passTimeUntilChecked(page);
    await expect(parts(page).readRevision).toContainText(
      shortRevision(satisfied),
    );
    await expectBadges(card, {
      shown: ["Ready for execution"],
      absent: [blockedByAnyDependency],
    });
  });
});
