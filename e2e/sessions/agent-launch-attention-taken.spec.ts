// A Taken card counts its sessions needing attention as Backlog cards do
// (./agent-launch-attention.spec.ts); each project counts only its own, and a
// affected session moves with its published story into Recently done.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  chooseProject,
  expectMembership,
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  doughnutSharedTitle,
  sharedStoryIdentity,
} from "../../dashboard/test-support/doughnutProject.ts";
import {
  notRefinedStory,
  publishStoryColumnsJourney,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  expectNotReloaded,
  expectSessionShown,
  markNotReloaded,
} from "../../dashboard/test-support/sessionStatePace.ts";
import {
  attentionCountsOn,
  publishedFactsOf,
} from "../../dashboard/test-support/storyCardAttention.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { selectedTakenFollowUp } from "../../dashboard/test-support/selectedStoryActions.ts";
import {
  openDoughWorkingSessions,
  openWithOpenSessions,
  type OpenSession,
} from "../../dashboard/test-support/storyCardOpenSessions.ts";
import { markDoneAnyway } from "../../dashboard/test-support/support/markDone.ts";
import { openTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";

// Cursor operations are outside this journey's proof; the harness
// stand-in skips an unused real runner while keeping the built preview.
test.use({
  projectFolders: ["open-dough", "doughnut"],
  cursorRunner: "stand-in",
});

const one = "1 session needs attention";

test.describe("a story's card counts the sessions that need attention", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("counts only the shown project's sessions and keeps an affected session on its published Done card", async ({
    page,
    dashboard,
  }) => {
    // Doughnut's Execution is open beside Open Dough's three.
    const doughnutSession: OpenSession = {
      project: "doughnut",
      identity: sharedStoryIdentity,
      title: doughnutSharedTitle,
      workflow: "Execution",
    };
    const {
      passOnePace,
      settled,
      show,
      board,
      card,
      entryOf,
      expectOpen,
      expectNothingStarted,
      becomes,
    } = await openWithOpenSessions(page, dashboard, columnsJourney, [
      ...openDoughWorkingSessions,
      doughnutSession,
    ]);
    const expectCounted = attentionCountsOn(board, card);
    await expectCounted({});
    becomes(notRefinedStory, "Execution", "done-live");
    becomes(takenStory, "Refinement", "forgotten");
    const takenColumns = {
      taken: [readyStory],
      backlog: [takenStory, notRefinedStory],
    };
    await markNotReloaded(page);
    await test.step("a Taken card counts the same way, and marking its last affected session done leaves no count", async () => {
      becomes(readyStory, "Execution", "stopped");
      await show(columnsJourney.taken, { pace: passOnePace });
      await expectMembership(page, takenColumns);
      const takenFacts = await publishedFactsOf(card(readyStory));
      await expectCounted({ [readyStory]: one, [notRefinedStory]: one });
      const followUp = await selectedTakenFollowUp(card(readyStory));
      await expect(followUp).toHaveCount(0);

      await markDoneAnyway(entryOf(readyStory, "Execution"));
      await expect(entryOf(readyStory, "Execution")).toHaveCount(0);
      await expectCounted({ [notRefinedStory]: one });
      await expect(followUp).toBeVisible();
      expect(await publishedFactsOf(card(readyStory))).toBe(takenFacts);
      await expectNotReloaded(page);
    });

    await test.step("another project counts only its own sessions, and a return or reload reads the count afresh", async () => {
      await chooseProject(page, "Doughnut");
      await settled();
      await expectOpen(doughnutSession);
      await expectCounted({});
      becomes(doughnutSharedTitle, "Execution", "blocked");
      becomes(notRefinedStory, "Execution", "failed");
      await passOnePace();
      await expectCounted({ [doughnutSharedTitle]: one });

      await chooseProject(page, "Open Dough");
      await expectCounted({ [notRefinedStory]: one });

      becomes(notRefinedStory, "Execution", "working");
      await page.reload();
      await settled();
      await expectCounted({});
    });

    await test.step("the published Done card keeps its affected session, reason and Open terminal", async () => {
      await markNotReloaded(page);
      becomes(notRefinedStory, "Execution", "done-live");
      await show(columnsJourney.completed, { pace: passOnePace });
      await expectMembership(page, {
        taken: [readyStory],
        backlog: [takenStory],
      });
      await expectCounted({});
      const kept = storyCardSessions(
        storyCard(parts(page).recentlyDone, notRefinedStory),
      );
      await expectSessionShown(kept, "Ready for review", true);
      await expect(openTerminalControl(kept)).toBeVisible();
      await expectNotReloaded(page);
    });
    expectNothingStarted();
  });
});
