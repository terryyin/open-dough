// Recent stories in Intent (../../src/recentStoriesControl.tsx), on the
// toolbar of the production page: a remembered row selects another
// story while Intent stays, and a remembered story no longer on the Board is
// selected with no story reference notice added. Browser history persistence
// across fresh dashboard frames: ../navigation/recent-stories-storage.spec.ts.

import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  tapWhereShown,
  useTouchScreen,
} from "../navigation/board-touch-page.ts";
import { dashboardActions } from "../navigation/dashboard-header-reading.ts";
import { projectRadio } from "../navigation/project-navigation-frame.ts";
import {
  popover,
  recent as recentButton,
  recentChoice,
  wholeProject,
} from "../navigation/recent-stories-frame.ts";
import { mountIntentCiPage } from "./intent-ci-page-mount.ts";
import { doughnutSource } from "./intent-ci-homepage-page.ts";
import {
  failingFailed,
  failingStory,
  fullSha,
  inertCiReads,
  mainPassed,
  openDoughSource,
  runningStory,
  storiesTakenWork,
} from "./intent-ci-status-fixtures.ts";
import { intentCiStatus } from "./intent-ci-status-page.ts";
import {
  intentRecentStories,
  showsIntentRecentStories,
  storyHeading,
} from "./intent-recent-stories-page.ts";
import { activateButton } from "../page-objects/activateButton.ts";

const intentReads = {
  intent: makeMe.anIntentReadSource
    .reading({
      readLocations: () =>
        Promise.resolve({ status: "configured" as const, locations: [] }),
      readFile: () => Promise.reject(new Error("Unexpected file read")),
      readCandidates: () => Promise.resolve({ status: "absent" as const }),
    })
    .please(),
  ci: inertCiReads(),
};
const recent = intentRecentStories(openDoughSource);

test("choosing another remembered story in Intent shows its start while Intent stays", async () => {
  const mounted = await mountIntentCiPage({
    work: storiesTakenWork,
    reads: intentReads,
  });
  await mounted.selectStory(runningStory.identity);
  await mounted.selectStory(failingStory.identity);
  await recent.lists([
    { identity: failingStory.identity, checked: true },
    { identity: runningStory.identity, checked: false },
  ]);

  await recent.chooseRow(runningStory.identity);
  await recent.showsStoryFromStart(runningStory.identity);
  await showsIntentRecentStories(runningStory.title);
});

test("Whole project from the Intent chooser clears the selected story and opens trunk CI", async () => {
  const mounted = await mountIntentCiPage({
    work: storiesTakenWork,
    reads: {
      ...intentReads,
      ci: inertCiReads({
        readStatus: (...[, branch]) =>
          Promise.resolve(
            branch === failingStory.branch ? failingFailed : mainPassed,
          ),
      }),
    },
  });
  await mounted.selectStory(failingStory.identity);
  const ci = intentCiStatus();
  await ci.judges(failingStory.branch);
  await recent.choose();

  await activateButton(wholeProject);

  await recent.intentStays();
  await showsIntentRecentStories();
  await expect.element(popover).not.toBeInTheDocument();
  await expect.element(projectRadio(openDoughSource.label)).toBeChecked();
  await expect
    .element(page.getByRole("main", { name: "Intent", exact: true }))
    .not.toHaveAttribute("data-selected-story");
  await ci.judges(openDoughSource.ref);
  await ci.answers("Passed at 4774f60 (Add login)");
  await recent.lists([{ identity: failingStory.identity, checked: false }]);
  await expect.element(wholeProject).toHaveAttribute("aria-current", "true");
  await recent.chooseRow(failingStory.identity);
  await recent.showsStoryFromStart(failingStory.identity);
});

test("a recent story in another project switches the project and reads its story in Intent", async () => {
  const otherStory = {
    ...failingStory,
    title: "Doughnut's story with the same identity",
  };
  const doughnutWork = makeMe.aPublishedWork
    .of(doughnutSource)
    .at(fullSha("c3c3c3c"))
    .taking({ ...otherStory, agent: "Sola" })
    .please();
  const mounted = await mountIntentCiPage({
    work: storiesTakenWork,
    otherWork: [doughnutWork],
    reads: intentReads,
    recentStories: [
      { project: doughnutSource.id, identity: otherStory.identity },
    ],
  });
  await mounted.selectStory(failingStory.identity);
  await expect.element(storyHeading).toHaveTextContent(failingStory.title);
  await showsIntentRecentStories(failingStory.title);

  await recent.chooseRow(otherStory.identity, doughnutSource);

  await expect.element(projectRadio(doughnutSource.label)).toBeChecked();
  await recent.showsStoryFromStart(otherStory.identity);
  await expect.element(storyHeading).toHaveTextContent(otherStory.title);
  await showsIntentRecentStories(otherStory.title);

  await activateButton(projectRadio(openDoughSource.label));
  await expect
    .element(recentButton)
    .toHaveAccessibleName("Recent stories, Whole project");
});

// Accepted cost: trusted Tab presses and taps, each waiting on a rendered
// frame, are the only proof that keyboard focus reaches and scrolls to the
// last choice of the short touch chooser; in-page activation cannot move focus.
test("the last recent choice stays reachable in the short touch chooser", async () => {
  const earlier = Array.from({ length: 9 }, (...[, index]) => ({
    project: openDoughSource.id,
    identity: `SEED-${710 + index}#recent`,
  }));
  await mountIntentCiPage({
    work: storiesTakenWork,
    viewport: { width: 390, height: 320 },
    reads: intentReads,
    recentStories: [
      ...earlier,
      { project: openDoughSource.id, identity: runningStory.identity },
    ],
  });
  await useTouchScreen();
  await tapWhereShown(recentButton.element());

  const last = recentChoice(openDoughSource.label, runningStory.identity);
  await userEvent.keyboard("{Tab}".repeat(earlier.length + 2));
  await expect.element(last).toHaveFocus();
  const dialog = popover.element();
  expect(dialog.scrollTop).toBeGreaterThan(0);
  expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    dashboardActions.element().getBoundingClientRect().bottom,
  );
  expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    innerHeight,
  );
  await tapWhereShown(last.element());

  await recent.showsStoryFromStart(runningStory.identity);
});

test("a remembered story unavailable in Intent keeps the chooser reachable with no Board notice", async () => {
  const gone = "GONE-1#nope";
  await mountIntentCiPage({
    work: storiesTakenWork,
    reads: intentReads,
    recentStories: [
      { project: openDoughSource.id, identity: gone },
      { project: openDoughSource.id, identity: failingStory.identity },
    ],
  });
  await showsIntentRecentStories();

  await recent.chooseRow(gone);
  await recent.selects(gone);
  await showsIntentRecentStories(gone);
  await recent.intentStays();
  expect(recent.noticeText()).toBe("");
  await recent.lists([
    { identity: gone, checked: true },
    { identity: failingStory.identity, checked: false },
  ]);
});
