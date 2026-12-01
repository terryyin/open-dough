import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ReadProblem } from "../../src/readProblem.ts";
import { expectDocumentStill, readsWhole } from "./board-accessibility.ts";
import {
  currentHistoryIndex,
  intent,
  mountPerspectiveFrame,
  params,
  project,
  showsProjectBoard,
  showsUnconfiguredIntent,
} from "./development-intent-frame-page.ts";
import { changePageAddress } from "../configuration/system-settings-frame.ts";
import {
  expectBoardWith,
  returnToBoard,
  reviewChanges,
} from "../review/back-to-board-page.ts";
import {
  banner,
  compactProject,
  dashboardActions,
  expectBannerRow,
  expectOnlyBannerControls,
  projectChoices,
  projectTabsFit,
} from "./dashboard-header-reading.ts";
import { fitsViewport } from "./frame-icon-control.ts";

function expectToolbarFits() {
  const controls = [
    ...dashboardActions.element().querySelectorAll("button, select"),
  ].filter((control) => control.checkVisibility());
  expect(controls.length).toBeGreaterThan(0);
  for (const control of controls)
    expect(fitsViewport(control), control.textContent).toBe(true);
}

test.each([
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
])(
  "an ordinary visit at $width px shows the Board under a banner of sessions, project and settings, and review opens by Review changes and closes by Back to Board",
  async (viewport) => {
    await mountPerspectiveFrame(viewport);
    await showsProjectBoard("Open Dough");
    expect(
      banner.getByRole("radiogroup", { name: "Perspective" }).query(),
    ).toBeNull();
    for (const name of ["Development", "Intent"])
      expect(page.getByRole("radio", { name, exact: true }).query()).toBeNull();
    const projectControl = projectTabsFit() ? projectChoices : compactProject;
    await expectBannerRow(projectControl);
    expectOnlyBannerControls();
    expectToolbarFits();
    const before = currentHistoryIndex();

    expect(fitsViewport(reviewChanges.element())).toBe(true);
    await reviewChanges.click();
    await showsUnconfiguredIntent("Open Dough");
    expect(currentHistoryIndex()).toBe(before + 1);
    expect(params().get("project")).toBeNull();
    expect(params().get("perspective")).toBe("intent");
    await expectBannerRow(projectControl);

    if (projectControl === compactProject)
      await compactProject.selectOptions("doughnut");
    else await project("Doughnut").click();
    const explanation = await showsUnconfiguredIntent("Doughnut");
    await expect
      .element(
        page.getByText(/Published work read at revision d7d7d7d, retrieved/),
      )
      .toBeInTheDocument();
    expect(params().get("project")).toBe("doughnut");
    expect(params().get("perspective")).toBe("intent");
    const content = intent.element().getBoundingClientRect();
    expect(content.top).toBeGreaterThanOrEqual(
      banner.element().getBoundingClientRect().bottom,
    );
    expect(content.top).toBeLessThan(viewport.height);
    expect(readsWhole(explanation.element())).toBe(true);

    await returnToBoard("pointer");
    await expectBoardWith(undefined);
    await showsProjectBoard("Doughnut");
    expect(params().get("project")).toBe("doughnut");
    expect(params().get("perspective")).toBeNull();
    expectToolbarFits();
    expectDocumentStill();
  },
);

test("with the published read failed, Intent still says only that no intent locations are configured, and Development keeps the read problem", async () => {
  const message =
    "The published backlog (.planning/PRODUCT-BACKLOG.md) is missing or inaccessible in Open Dough (HTTP 404).";
  await mountPerspectiveFrame(undefined, { failure: new ReadProblem(message) });
  const problem = page.getByRole("alert").filter({ hasText: message });
  async function expectFailedDevelopmentRead() {
    await expect
      .element(
        problem.getByRole("heading", {
          name: "Published work could not be read",
        }),
      )
      .toBeVisible();
    await expect
      .element(problem.getByText(message, { exact: true }))
      .toBeVisible();
    await expect
      .element(
        problem.getByText(
          /No published work is shown, because none has been read\./,
        ),
      )
      .toBeVisible();
    await expect
      .element(
        problem.getByText("Reload the page to read again.", { exact: true }),
      )
      .toBeVisible();
    await expect.element(project("Open Dough")).toBeChecked();
    for (const snapshot of [
      page.getByRole("region", { name: "Board", exact: true }),
      page.getByRole("article"),
      page.getByText(
        /\d+ entr(y|ies)|entries are recorded|Reading published work/,
      ),
      page.getByRole("heading", { name: "Near-future direction" }),
    ])
      await expect.element(snapshot).not.toBeInTheDocument();
  }
  await expectFailedDevelopmentRead();

  changePageAddress("project=open-dough&perspective=intent");
  await showsUnconfiguredIntent("Open Dough");
  await expect
    .element(problem.getByText(message, { exact: true }))
    .toBeVisible();
  await returnToBoard("pointer");
  await expectFailedDevelopmentRead();
});
