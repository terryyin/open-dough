// Example 5: a published completion is selected by its Recently done
// card's empty area. Intent's story header names it by its done record's
// title, its identity and the revisions of its published history comparison,
// which differ from the published revision Intent describes
// (ADR 0008), since trunk has advanced past the completion. The test file the
// story deleted is absent from the published tree, yet stays in Intent as
// removed in both "Changes only" states, with the deletion diff
// Review changes shows; the modified and added files show Review's diffs
// too. That a diff is the same in both states is proved with the moves
// (./intent-story-changes-moves.spec.ts). Historical source and missing-history
// reading: ./intent-story-completed-source.spec.ts. Intent coverage shows the
// saved assessment as stored. Workspace: ./intent-story-changes.spec.ts.
// Selecting the done story and pressing Review changes opens path reading,
// and toggling its selection clears the highlight on the Board.

import {
  pressToolbarReviewChanges,
  returnToBoard,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import { expandIntentGroup } from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import {
  completedChanges as changed,
  selectCompletedStoryInIntent,
} from "../../dashboard/test-support/support/intentCompletedStory.ts";
import {
  intentLocationsRepository,
  intentTrunkCompletionOntoTip,
} from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import { intentStory } from "../../dashboard/test-support/support/intentStoryPage.ts";
import {
  kindStyles,
  nameStyle,
} from "../../dashboard/test-support/support/changeKindStyle.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import {
  emptyArea,
  expectSelected,
} from "../../dashboard/test-support/storyCardSelection.ts";

const gone = "dashboard/tests/gone.spec.ts";

const report =
  "Outcome: Caught\nPromise: Keep the removed file in the story lens.\n" +
  'Fault: Treat a literal <img src="proof"> as source markup.\n' +
  "Evidence: The maintained assertion failed after the edit and passed after restoration.\n\n" +
  "Test runtime: 2.1 s (measured by the runner)\n" +
  "Human effort: unavailable (no human intervention observed)\n" +
  "Agent effort: 1 min (estimated from the work log)\n" +
  "Invocation-to-report elapsed: 74 s (measured by the host clock)\n";

const originRepository = intentTrunkCompletionOntoTip(
  { completedTests: true, advance: true, intentCoverage: { report } },
  intentLocationsRepository(),
).please();

test.use({ originRepository });

test("Intent overlays a completed story's published history comparison, naming it and its revisions apart from the published revision", async ({
  page,
  origin,
}) => {
  const { completion, published } =
    await test.step("Given trunk advanced past Story A's completion", () => ({
      completion: origin.revision("completion"),
      published: origin.revision("advance after completion"),
    }));
  const { card, intent } =
    await test.step("When I open Story A in Intent", () =>
      selectCompletedStoryInIntent(page, origin, published));
  const story = intentStory(intent);
  const scoped = story.summary;

  await test.step("Intent names the completed story by its done record's title and identity", async () => {
    await expect(intent).toHaveAttribute("data-selected-story", "SEED-A#a");
    await expect(story.title).toHaveText("Story A");
    await expect(
      scoped.getByRole("heading", { name: "Intent coverage" }),
    ).toHaveCount(0);
    await story.headerDetail();
    await expect(story.header.identity).toHaveText("SEED-A#a");
  });

  await test.step("Intent coverage shows the exact saved assessment and all four costs as text", async () => {
    await story.chooseTab("Intent coverage");
    const coverage = intent.getByRole("region", { name: "Intent coverage" });
    await expect(
      coverage.getByRole("heading", { name: "Intent coverage" }),
    ).toBeVisible();
    const result = coverage.locator(".intent-story-coverage-text");
    await expect(result).toBeVisible();
    await expect(result).toHaveCSS("white-space", "pre-wrap");
    expect(await result.textContent()).toBe(report);
    await expect(result.locator("img")).toHaveCount(0);
    await story.browseFiles();
  });

  await test.step("the compared revisions are the published comparison's, not Intent's published revision", async () => {
    await expect(story.header.publishedCompletion).toHaveText(completion);
    await expect(story.header.publishedBaseline).toHaveText(/^[a-f0-9]{40}$/);
    const baseline = await story.header.publishedBaseline.innerText();
    expect(published).not.toBe(completion);
    expect(baseline).not.toBe(published);
    expect(baseline).not.toBe(completion);
  });

  await test.step("the deleted file is absent from the published tree", () => {
    const tree = git(origin.origin, "ls-tree", "-r", "--name-only", published);
    expect(tree.split("\n")).not.toContain(gone);
    expect(tree.split("\n")).toContain("dashboard/tests/a.spec.ts");
  });

  const style = await kindStyles(intent);
  for (const only of [false, true]) {
    const state = only ? "on" : "off";
    await story.changesOnly().setChecked(only);
    await expect(story.changesOnly()).toBeChecked({ checked: only });

    await test.step(`Changes only ${state}: the deleted, modified, and added files show by kind`, async () => {
      await expandIntentGroup(intent, "dashboard/tests");
      for (const [name, expected] of [
        [changed.deleted, style.deleted],
        [changed.modified, style.modified],
        [changed.added, style.added],
      ] as const) {
        const file = story.file(name);
        await expect(file).toHaveCount(1);
        await expect(file).toBeVisible();
        expect(await nameStyle(file)).toEqual(expected);
      }
      // The unchanged folder stays in the whole tree only.
      await expect(story.folderToggle("other", false)).toHaveCount(
        only ? 0 : 1,
      );
    });
  }

  const inIntent = new Map<string, string>();
  await test.step("each changed file opens its completed change", async () => {
    for (const name of Object.values(changed)) {
      inIntent.set(name, await story.diff(name));
    }
    expect(inIntent.get(changed.deleted)).toContain("gone 0");
    expect(inIntent.get(changed.modified)).toContain("completed");
    expect(inIntent.get(changed.added)).toContain("added");
  });

  await test.step("Review changes opens path reading and the Board highlight stays until cleared", async () => {
    await returnToBoard(page);
    await showColumn(page, "Recently done");
    await emptyArea(card).click();
    await expectSelected(card, false);
    await pressToolbarReviewChanges(page, card);
    await expect(story.filesReading).toBeVisible();
    await expect(intent).toHaveAttribute("data-selected-story", "SEED-A#a");
    await expect(story.title).toHaveText("Story A");
    await returnToBoard(page);
    await showColumn(page, "Recently done");
    await expectSelected(card, true);
    await emptyArea(card).click();
    await expectSelected(card, false);
    await page.goBack();
    await expect(intent).not.toHaveAttribute("data-selected-story");
    await expect(scoped).toHaveCount(0);
  });
});
