// Where the newer-version notice stands on each page that has a banner, and
// what it leaves in place there.
import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { DashboardApplication } from "../../src/App.tsx";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { withPagePreferences } from "../../test-support/component-mount/framePreferences.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { settingsReplies } from "../configuration/system-settings-reads.ts";
import { expectDocumentStill } from "./board-accessibility.ts";
import { boardFrameMachineSessions } from "./board-frame-machine-sessions.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { boardWork, longBacklog } from "./board-work.ts";
import { banner } from "./dashboard-header-reading.ts";
import {
  later,
  loaded,
  newerVersionNotice as notice,
  servedDeployment,
} from "./newer-version-notice-page.ts";
import { activate, popover, recent } from "./recent-stories-frame.ts";

const phone = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

async function standsBeneathBanner() {
  await notice.showsOnce();
  await expect
    .poll(() => notice.status.element().getBoundingClientRect().top)
    .toBeCloseTo(banner.element().getBoundingClientRect().bottom, 1);
}

async function mountWithoutBoard(projects: readonly PublishedSource[]) {
  withPagePreferences();
  const served = servedDeployment(loaded);
  await mountComponent(
    createElement(DashboardApplication, {
      configuration: {
        projects,
        problem: undefined,
        replaceProjects: () => {},
      },
      reads: pageReadsSupplying({
        deployment: served.deployment,
        machine: boardFrameMachineSessions({}),
      }),
      settingsSources: settingsReplies(),
    }),
    { viewport: phone },
  );
  return served;
}

test.each([
  ["No projects configured", []],
  ["All projects are hidden", [{ ...boardWork([]).source, hidden: true }]],
] as const)(
  "the page saying “%s” shows the notice beneath its banner",
  async (heading, projects) => {
    const served = await mountWithoutBoard(projects);
    await expect
      .element(page.getByRole("heading", { name: heading, exact: true }))
      .toBeVisible();
    served.serves(later);
    await served.untilNextCheck();
    await standsBeneathBanner();
  },
);

test.each([
  { width: "phone", viewport: phone },
  { width: "desktop", viewport: desktop },
])(
  "at $width width the notice takes its row from the Board, which keeps its scroll position and stays within the window",
  async ({ viewport }) => {
    const served = servedDeployment(loaded);
    await mountBoardFrame(
      boardWork(longBacklog),
      viewport,
      "stories",
      {},
      { deployment: served.deployment },
    );
    const board = document.querySelector(".board-scroll") as HTMLElement;
    await expect
      .poll(() => {
        board.scrollTop = 200;
        return board.scrollTop;
      })
      .toBe(200);
    served.serves(later);
    await served.untilNextCheck();

    await standsBeneathBanner();
    expect(board.scrollTop).toBe(200);
    const { top, bottom } = board.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(
      notice.status.element().getBoundingClientRect().bottom,
    );
    expect(bottom).toBeCloseTo(innerHeight, 0);
    expectDocumentStill();
  },
);

test("Recent stories leaves out the notice's row from the room it may fill", async () => {
  const served = servedDeployment(loaded);
  await mountBoardFrame(
    boardWork(longBacklog),
    phone,
    "stories",
    {},
    { deployment: served.deployment },
  );
  served.serves(later);
  await served.untilNextCheck();
  await notice.showsOnce();

  await activate(recent);
  await expect.element(popover).toBeVisible();
  await expect
    .poll(() => {
      const list = popover.element();
      return (
        list.getBoundingClientRect().top +
        parseFloat(getComputedStyle(list).maxHeight)
      );
    })
    .toBeLessThanOrEqual(innerHeight);
});
