import { reviewCurrentScope } from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  chooseIntentOnly,
  fileSource,
  sourceFile,
  sourceLineNumbers,
  sourceText,
  openLocationSummary,
  testConfiguration,
} from "../../dashboard/test-support/intentCodeBrowsePage.ts";
// Intent browses and reads configured Gherkin source at the observed revision
// (../../dashboard/src/IntentPerspective.tsx): Doughnut-like and Pygardon-like locations,
// nested folders after expand, exact text with line numbers and Gherkin
// styling, and project change. Layout scrolling lives in
// `../../dashboard/frontend-tests/intent/intent-gherkin-layout.spec.ts`.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  chooseProject,
  parts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  expandIntentFolders,
  expandIntentGroup,
  expectAddress,
  expectIntentGroupsCollapsed,
  purposeRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import { intentModeTab } from "../../dashboard/test-support/intentModePage.ts";
import {
  colourOf,
  sourceToken,
} from "../../dashboard/test-support/pageColours.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  doughnut,
  doughnutSettings,
  packagedFeature,
  publishIntentProject,
  pygardon,
  pygardonSettings,
  recallFeature,
} from "../../dashboard/test-support/intentGherkinBrowseFixtures.ts";

test("Intent browses Doughnut and Pygardon Gherkin locations, reads exact text with line numbers, and replaces content on project change", async ({
  afterGitHubStops,
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const doughnutPin = (
    await publishIntentProject(
      page,
      doughnut,
      doughnutSettings,
      {
        "e2e_test/features/recall/recall_note.feature": recallFeature,
        "e2e_test/features/recall/__image_snapshots__/recall.png": "png-bytes",
      },
      afterGitHubStops,
    )
  ).revision;
  const pygardonPin = (
    await publishIntentProject(
      page,
      pygardon,
      pygardonSettings,
      {
        "e2e_test/features/smoke/smoke.feature": "Feature: Smoke\n",
        "e2e_test/packaged/features/packaged.feature": packagedFeature,
      },
      afterGitHubStops,
    )
  ).revision;

  await openUntilRead(page, "/?project=doughnut");
  await reviewCurrentScope(page);
  const { intent } = parts(page);
  await expect(
    intent.getByRole("heading", { name: "No story selected", exact: true }),
  ).toBeVisible();
  await expectIntentGroupsCollapsed(intent);
  await chooseIntentOnly(intent);
  const config = testConfiguration(
    await openLocationSummary(intent, "e2e_test/features"),
  );
  await expect(config).toContainText("gherkin");

  await test.step("selecting a nested feature shows exact text, line numbers and the observed revision", async () => {
    await expandIntentGroup(intent, "e2e_test/features");
    await expandIntentFolders(intent, "e2e_test/features");
    await expect(
      intent.getByRole("button", { name: "recall", exact: true }),
    ).toBeVisible();
    const feature = sourceFile(
      intent,
      "e2e_test/features/recall/recall_note.feature",
    );
    await expect(feature).toBeVisible();
    await expect(
      intent.getByRole("button", { name: /recall\.png/ }),
    ).toHaveCount(0);
    await feature.click();
    const source = fileSource(
      intent,
      "e2e_test/features/recall/recall_note.feature",
    );
    await expect(source).toContainText("Feature: Recall a note");
    await expect(source).toContainText("Given a notebook with a note titled");
    await expect(sourceLineNumbers(source).first()).toHaveText("1");
    await expect(intent).toContainText(
      `at revision ${shortRevision(doughnutPin)}`,
    );
  });

  await test.step("Gherkin keywords and steps are styled; line text equals the source; copy excludes line numbers", async () => {
    const source = fileSource(
      intent,
      "e2e_test/features/recall/recall_note.feature",
    );
    const keyword = sourceToken(source, /^Feature$/);
    const step = sourceToken(source, /^Given $/);
    const plain = sourceToken(source, /^a notebook with a note titled $/);
    await expect(keyword).toBeVisible();
    await expect(step).toBeVisible();
    await expect(plain).toBeVisible();
    const keywordColour = await colourOf(keyword);
    const stepColour = await colourOf(step);
    const plainColour = await colourOf(plain);
    expect(keywordColour).not.toBe(plainColour);
    expect(stepColour).not.toBe(plainColour);
    expect(keywordColour).toBe(stepColour);

    const lineText = await sourceText(source);
    expect(lineText).toBe(recallFeature);

    const selected = await source.evaluate((pre) => {
      const selection = window.getSelection();
      if (selection === null) return "";
      selection.removeAllRanges();
      const range = document.createRange();
      range.selectNodeContents(pre);
      selection.addRange(range);
      return selection.toString();
    });
    expect(selected).toBe(recallFeature);
    expect(selected).not.toMatch(/(^|\n)\d+(\n|$)/);
  });

  await test.step("choosing Pygardon replaces Doughnut's tree and text; both locations browse", async () => {
    await chooseProject(page, "Pygardon");
    await expect(intent).not.toContainText("Feature: Recall a note");
    await expect(
      sourceFile(intent, "e2e_test/features/recall/recall_note.feature"),
    ).toHaveCount(0);
    await expectIntentGroupsCollapsed(intent);
    await chooseIntentOnly(intent);
    await expect(intentModeTab(intent, "CI status")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      intent.getByRole("region", { name: "CI status", exact: true }),
    ).toBeVisible();
    await expect(purposeRegion(intent)).toHaveCount(0);
    await expandIntentGroup(intent, "e2e_test/packaged/features");
    await sourceFile(
      intent,
      "e2e_test/packaged/features/packaged.feature",
    ).click();
    await expect(
      fileSource(intent, "e2e_test/packaged/features/packaged.feature"),
    ).toContainText("Feature: Packaged feature");
    await expect(intent).toContainText(
      `at revision ${shortRevision(pygardonPin)}`,
    );
    expectAddress(page, { project: "pygardon", perspective: "intent" });
  });
});
