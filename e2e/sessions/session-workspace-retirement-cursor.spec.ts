import { readFinalReport } from "../../dashboard/test-support/finalReportPages.ts";
import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// Recorded Cursor workspace retirement uses the shared passive final report:
// the retained explicit report is Cursor's result source, read without
// opening, resuming, or taking control of the session.
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { test, expect } from "../../dashboard/test-support/dashboardTest.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import { stored } from "../../dashboard/test-support/support/codexLaunch.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  sessionStateOf,
  sessionUnreadReportOf,
  storyCardAttentionOf,
  storyCardSessions,
  shownDoneSessionEntriesOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  publishStoryColumnsJourney,
  notRefinedStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import { openStoryColumnsJourney } from "../../dashboard/test-support/storyColumnsPage.ts";
import {
  keepTrackedClosureEvidence,
  plantTrackedClosureRepository,
  recordedCursor,
  report,
  save,
} from "../../dashboard/test-support/support/retainedReport.ts";
import { launchStoreFile } from "../../dashboard/test-support/support/launchStore.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { markDone } from "../../dashboard/test-support/support/markDone.ts";
import {
  productClosureEvidencePresent,
  workspaceMissing,
} from "../../dashboard/src/sessionAccess.ts";

// These journeys read the Cursor runner's held sessions.
test.use({ projectFolders: ["open-dough"], cursorRunner: "real" });
let journey: StoryColumnsJourney;
test.beforeAll(async () => {
  journey = await publishStoryColumnsJourney();
});
test.afterAll(() => (journey as StoryColumnsJourney | undefined)?.cleanup());

test("retired Cursor workspace opens retained report without opening terminal and preserves read/done intent", async ({
  page,
  dashboard,
}) => {
  const { record, workspace } = await recordedCursor(dashboard);
  rmSync(workspace, { recursive: true });
  const baseline = readFileSync(launchStoreFile(dashboard.home), "utf8");
  const { card, settled } = await openStoryColumnsJourney(page, journey);
  await reloadUntilRead(page);
  await settled();
  const entry = storyCardSessions(card(notRefinedStory));
  await expect(sessionStateOf(entry)).toContainText("Completed with attention");
  await expect(storyCardAttentionOf(card(notRefinedStory))).toHaveText(
    "1 session needs attention",
  );
  await expect(entry).toContainText("saved workspace is missing");
  await expect(
    entry.getByText(workspaceMissing, { exact: true }),
  ).toBeVisible();
  const { panel, reportText } = await readFinalReport(entry);
  await expect(reportText).toHaveText(report);
  await expect(panel).toContainText(
    "Mark as done acknowledges this session; it does not complete the story.",
  );
  await expect(panel).toContainText(workspace);
  await expect(terminalPanel(page)).toHaveCount(0);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  // Reading is passive: it changes no read or done mark in the saved record.
  expect(readFileSync(launchStoreFile(dashboard.home), "utf8")).toBe(baseline);
  await closeSidePanel(panel);
  await entry.getByRole("button", { name: "Mark as read" }).click();
  await expect
    .poll(() => stored(dashboard.home)[0]?.reportRead)
    .toBe(record.completion?.receipt);
  await expect(sessionStateOf(entry)).toContainText("Completed with attention");
  await expect(sessionUnreadReportOf(entry)).toHaveCount(0);
  await readFinalReport(entry);
  await expect(reportText).toHaveText(report);
  await markDone(panel);
  await expect(panel).toHaveCount(0);
  const doneAt = stored(dashboard.home)[0]?.doneAt;
  expect(doneAt).toBeDefined();
  await reloadUntilRead(page);
  await settled();
  const doneEntry = await shownDoneSessionEntriesOf(
    page,
    notRefinedStory,
    record.session.sessionId,
  );
  await expect(doneEntry).toContainText("Done");
  await readFinalReport(doneEntry);
  await expect(reportText).toHaveText(report);
  await expect(terminalPanel(page)).toHaveCount(0);
  expect(stored(dashboard.home)[0]?.doneAt).toBe(doneAt);
});

test("missing Cursor workspace with quiet empty completion keeps report and directory facts independent", async ({
  page,
  dashboard,
}) => {
  const { workspace } = await recordedCursor(dashboard, "");
  rmSync(workspace, { recursive: true });
  const baseline = readFileSync(launchStoreFile(dashboard.home), "utf8");
  const { card, settled } = await openStoryColumnsJourney(page, journey);
  await settled();
  const { panel, reportText } = await readFinalReport(
    storyCardSessions(card(notRefinedStory)),
  );
  await expect(panel).toContainText(
    "Quiet completion was recorded with no attention message.",
  );
  await expect(panel).toContainText(
    `${hostName("cursor")} cannot read a native final report here.`,
  );
  await expect(panel).toContainText("The saved conversation is unchanged.");
  await expect(panel).toContainText(workspaceMissing);
  await expect(panel).not.toContainText(
    "No retained final report is available.",
  );
  await expect(panel).not.toContainText(productClosureEvidencePresent);
  await expect(reportText).toHaveCount(0);
  await expect(terminalPanel(page)).toHaveCount(0);
  expect(readFileSync(launchStoreFile(dashboard.home), "utf8")).toBe(baseline);
});

test("missing Cursor workspace without completion states product closure, unavailable terminal, and unsaved final message separately", async ({
  page,
  dashboard,
}) => {
  const { record, workspace } = await recordedCursor(dashboard, "");
  const closureRepository = path.join(dashboard.home, "closure-repository");
  const { revision } = plantTrackedClosureRepository(closureRepository);
  const closed = keepTrackedClosureEvidence(
    record,
    closureRepository,
    revision,
    workspace,
  );
  const withoutCompletion = { ...closed };
  delete withoutCompletion.completion;
  save(dashboard.home, [withoutCompletion]);
  rmSync(workspace, { recursive: true });
  const baseline = readFileSync(launchStoreFile(dashboard.home), "utf8");
  const { card, settled } = await openStoryColumnsJourney(page, journey);
  await settled();
  const { panel, reportText } = await readFinalReport(
    storyCardSessions(card(notRefinedStory)),
  );
  await expect(panel).toContainText(productClosureEvidencePresent);
  await expect(panel).toContainText(workspaceMissing);
  await expect(panel).toContainText("No final dashboard message was saved.");
  await expect(panel).toContainText(
    `${hostName("cursor")} cannot read a native final report here.`,
  );
  await expect(panel).not.toContainText(
    "No retained final report is available.",
  );
  await expect(reportText).toHaveCount(0);
  await expect(terminalPanel(page)).toHaveCount(0);
  expect(readFileSync(launchStoreFile(dashboard.home), "utf8")).toBe(baseline);
});
