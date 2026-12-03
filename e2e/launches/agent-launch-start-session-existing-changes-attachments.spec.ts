// Execution checkout Existing changes keeps attached images through Back; Continue
// with existing changes sends them once, copied under launch-attachments
// (SEED-204 E6 / commitments 7e, 7f).

import { realpathSync, readFileSync } from "node:fs";
import {
  attempts,
  recordsOf,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import {
  dirty,
  status,
} from "../../dashboard/test-support/support/executionCheckoutChanges.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  openBacklog,
  originMain,
} from "../../dashboard/test-support/support/originBacklog.ts";
import {
  executionCheckoutSession,
  recordStarts,
  sessionBlock,
} from "../../dashboard/test-support/support/startSessionLanding.ts";
import { expectAdHocReportingInput } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { expectBorrowedStarts } from "../../dashboard/test-support/support/unattachedLaunchAssertions.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import {
  expectCopiedAttachmentPath,
  launchAttachmentClaimsRoot,
  launchAttachmentsRoot,
  listedMachineDirs,
  pngA,
  writePickedImages,
} from "../../dashboard/test-support/support/launchAttachmentFixtures.ts";

const text = "Explain how launch records are stored";

test("existing changes Back keeps images; Continue sends them copied once", async ({
  page,
  dashboard,
  origin,
}, testInfo) => {
  const starts = recordStarts(origin);
  await openBacklog(page, origin);
  const before = await originMain(origin);
  dirty(origin.project);
  const changes = status(origin.project);

  const picked = writePickedImages(testInfo, [
    { name: "card.png", bytes: pngA },
  ]);
  const launch = await openProjectLaunch(page, "Open Dough");
  const dialog = launch.dialog;
  await launch.fillDraft(text);
  await launch.attach(picked);
  const list = dialog.getByRole("list", { name: "Attached images" });
  await expect(list.getByText("Image 1 · card.png")).toBeVisible();
  await launch.choose("After checks", "Automatically land");

  await launch.start();

  const { heading: warning, back, proceed } = launch.existingChangesWarning();
  await expect(warning).toBeFocused();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await attempts(dashboard)).toEqual([]);
  expect(listedMachineDirs(launchAttachmentsRoot(dashboard.home))).toEqual([]);
  expect(listedMachineDirs(launchAttachmentClaimsRoot(dashboard.home))).toEqual(
    [],
  );

  await back.click();
  await expect(launch.startButton).toBeFocused();
  await expect(launch.draft).toHaveValue(text);
  await expect(list.getByText("Image 1 · card.png")).toBeVisible();
  await expect(
    launch.radio("After checks", "Automatically land"),
  ).toBeChecked();
  await expect(warning).toHaveCount(0);
  expect(status(origin.project)).toBe(changes);

  dashboard.claudeScenario("launched");
  await launch.start();
  await expect(warning).toBeFocused();
  await proceed.click();
  await launch.expectHidden();

  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
  await expect
    .poll(async () => {
      const [record] = (await recordsOf(
        dashboard,
        "open-dough",
      )) as LaunchRecord[];
      return record?.establishedSession;
    })
    .toEqual(executionCheckoutSession(origin.project, "auto-land", before));
  const [call] = dashboard.claudeLaunchCalls();
  expect(call?.cwd).toBe(realpathSync(origin.project));
  const [record] = (await recordsOf(dashboard, "open-dough")) as LaunchRecord[];
  const session = executionCheckoutSession(origin.project, "auto-land", before);
  const [images] = expectAdHocReportingInput(
    call?.argv.at(-1) ?? "",
    text,
    record?.request,
    dashboard,
    sessionBlock(session),
  );
  const expectedPrefix = "Attached images:\n1. ";
  expect(images?.startsWith(expectedPrefix)).toBe(true);
  const attachedPath = images?.slice(expectedPrefix.length) ?? "";
  expectCopiedAttachmentPath(attachedPath, dashboard.home, "1-card.png");
  expect(readFileSync(attachedPath)).toEqual(pngA);
  expect(listedMachineDirs(launchAttachmentsRoot(dashboard.home))).toHaveLength(
    1,
  );
  expect(listedMachineDirs(launchAttachmentClaimsRoot(dashboard.home))).toEqual(
    [],
  );
  expect(record?.request.attachments).toEqual([attachedPath]);
  expectBorrowedStarts(
    starts,
    origin.project,
    "auto-land",
    record,
    dashboard.home,
  );
});
