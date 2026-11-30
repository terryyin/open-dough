// Review changes on a Backlog or Taken story's card, in the mounted Board
// frame: it follows the card's facts within the card, and the keyboard reaches
// it after the action row's Inspect story opens the card's detail.
// Opening it shows Intent's Changes for that story with the Changes tab
// focused. Which inputs offer it is the production
// rule's (`storyComparisonOffered`, proven in
// ../../backend-tests/review/story-review-workspace.spec.ts); these cases
// render a launch, a preparation, a claim and no workspace across the columns.

import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { paintContrast } from "../configuration/system-settings-reading.ts";
import { intentStoryCompare } from "../intent/intent-story-compare-page.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { emptyMachineAnswer } from "../navigation/board-frame-observation-supply.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { tabTo } from "../navigation/board-accessibility.ts";
import { storyHideDetail, storyInspect } from "../page-objects/storyActions.ts";

type Region = ReturnType<typeof page.getByRole>;

const subject = story("Review the story's changes", 71);
const workspace = { workspace: "/tmp/card-review", branch: "claude/story" };

const sources = {
  launch: () =>
    makeMe.aMachineAnswer
      .observingOpen(
        makeMe.aLaunchRecord
          .executing(subject)
          .onStoryBranch(workspace)
          .withLanding(
            makeMe.aLaunchLanding
              .comparing({ base: "1".repeat(40), revision: "2".repeat(40) })
              .please(),
          )
          .please(),
      )
      .please(),
  preparation: () =>
    makeMe.aMachineAnswer
      .observingOpen(
        makeMe.aLaunchRecord
          .refining(subject)
          .onStoryBranch(workspace)
          .please(),
      )
      .please(),
  claim: () =>
    makeMe.aMachineAnswer
      .holdingWorkspaces({
        ...workspace,
        source: "open-dough",
        identity: subject.identity,
        agent: "Yui",
      })
      .please(),
  none: () => makeMe.aMachineAnswer.please(),
};

async function mountCard(
  column: "Backlog" | "Taken",
  answer: MachineAnswer,
  viewport = { width: 1920, height: 900 },
) {
  await mountBoardFrame(
    boardWork(
      column === "Backlog" ? [subject] : [],
      column === "Taken" ? { taken: [subject] } : {},
    ),
    viewport,
    "stories",
    { answer: { ...emptyMachineAnswer(), ...answer } },
  );
  const card = boardReading
    .column(column)
    .getByRole("article", { name: subject.title, exact: true });
  await expect.element(card).toBeVisible();
  return card;
}

const reviewChanges = (card: Region) =>
  card.getByRole("button", { name: "Review changes" });

async function expectChangesOpened() {
  const intent = page.getByRole("main", { name: "Intent", exact: true });
  const feedback = intentStoryCompare().header;
  await expect
    .element(intent)
    .toHaveAttribute("data-selected-story", subject.identity);
  await expect.element(feedback).toHaveFocus();
}

const box = (region: Region) => region.element().getBoundingClientRect();

test.each([
  { width: 1920, height: 900 },
  { width: 320, height: 900 },
])(
  "at $width px Review changes follows the card's facts, and the keyboard reaches it after the row's Inspect story opens the detail and focuses the comparison feedback",
  async ({ width, height }) => {
    const card = await mountCard("Backlog", sources.launch(), {
      width,
      height,
    });
    const action = reviewChanges(card);
    await expect.element(action).toBeVisible();
    const heading = box(card.getByRole("heading", { level: 3 }));
    expect(box(action).top).toBeGreaterThanOrEqual(heading.bottom - 1);
    expect(box(action).right).toBeLessThanOrEqual(box(card).right);
    const glyphs = action.element().querySelectorAll("svg");
    expect(action.element().firstElementChild).toBe(
      action.element().querySelector("svg.lucide-git-compare"),
    );
    expect(glyphs[glyphs.length - 1]).toBe(
      action.element().querySelector("svg.lucide-arrow-right"),
    );
    await expect.element(action).toHaveAccessibleName("Review changes");
    for (const glyph of glyphs) {
      expect(glyph.getAttribute("aria-hidden")).toBe("true");
      expect(
        paintContrast(glyph, [getComputedStyle(glyph).color]),
      ).toBeGreaterThanOrEqual(3);
    }
    (await storyInspect(card)).element().focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(await storyHideDetail(card)).toHaveFocus();
    await expect
      .element(
        card.getByRole("region", { name: `Detail for ${subject.title}` }),
      )
      .toBeVisible();
    await tabTo(action.element());
    await userEvent.keyboard("{Enter}");
    await expectChangesOpened();
  },
);

test.each([{ column: "Taken", source: "preparation" }] as const)(
  "a $column card offered Review changes by a $source focuses its comparison feedback",
  async ({ column, source }) => {
    const card = await mountCard(column, sources[source]());
    await reviewChanges(card).click();
    await expectChangesOpened();
  },
);

test("a Backlog card with only an unpublished workspace offers no Review changes", async () => {
  const card = await mountCard("Backlog", sources.claim());
  await expect.element(reviewChanges(card)).not.toBeInTheDocument();
});

test("a Taken card with no workspace opens its published Review changes", async () => {
  const card = await mountCard("Taken", sources.none());
  await reviewChanges(card).click();
  await expectChangesOpened();
});
