import {
  test,
  expect,
} from "../../dashboard/test-support/support/voiceTest.ts";
import { expectClaudeAdHocDraft } from "./claudeLaunchObservation.ts";
import { startAndSettle } from "../../dashboard/test-support/startSessionPage.ts";
import {
  observeMicrophone,
  openedMicrophoneTracks,
  recordClip,
  retryControl,
} from "../../dashboard/test-support/support/voicePage.ts";
import {
  openVoiceDraft,
  recovered,
  voiceBrowserOptions,
  originalDraft,
} from "../../dashboard/test-support/support/voiceRecovery.ts";
import { instructionProblems } from "../../dashboard/src/instructionTranscription.ts";
test.use(voiceBrowserOptions);
test.beforeEach(async ({ page }) => {
  await observeMicrophone(page);
});

test("explicit retry after refusal appends once without failed text, then editable text reaches Start", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  provider.reply(
    403,
    JSON.stringify({
      text: "Stale rejected words",
      error: "private-provider-diagnostic",
    }),
  );
  await recordClip(launch);
  await recovered(
    dashboard,
    provider,
    launch,
    instructionProblems.authentication,
    1,
  );
  expect(provider.calls[0]?.bytes).toBeGreaterThan(0);
  provider.setText("Fresh retry only");
  await retryControl(launch).click();
  await expect(launch.draft).toHaveValue(
    `${originalDraft}\n\nFresh retry only`,
  );
  await expect(launch.dialog.getByRole("alert")).toHaveCount(0);
  await expect(retryControl(launch)).toHaveCount(0);
  expect(provider.calls).toHaveLength(2);
  expect(provider.calls[1]?.bytes).toBe(provider.calls[0]?.bytes);
  expect(await openedMicrophoneTracks(page)).toBe(1);
  expect(dashboard.claudeCalls()).toEqual([]);
  const edited = `${originalDraft}\n\nReview before implementing`;
  await launch.fillDraft(edited);
  expect(dashboard.claudeCalls()).toEqual([]);
  const outcome = await startAndSettle(page, dashboard, launch);
  expectClaudeAdHocDraft(
    dashboard,
    outcome,
    edited,
    "Open Dough · Ad hoc · Keep this work local Review before implementing",
  );
  expect(provider.calls).toHaveLength(2);
});

test("Cancel while transcribing ends the held provider request and launches nothing", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  provider.hold();
  await recordClip(launch);
  await expect.poll(() => provider.calls.length).toBe(1);
  await launch.dialog.getByRole("button", { name: "Cancel" }).click();
  await expect.poll(provider.disconnected).toBe(1);
  expect(dashboard.claudeCalls()).toEqual([]);
});

test.describe("deadline", () => {
  test.use({ transcriptionDeadlineMs: 500 });
  test("the actual 60-second deadline aborts held upstream work and restores typed Start", async ({
    page,
    dashboard,
    provider,
    launchJourney,
  }) => {
    const launch = await openVoiceDraft(page, dashboard, launchJourney);
    provider.hold();
    await recordClip(launch);
    await recovered(
      dashboard,
      provider,
      launch,
      instructionProblems.timeout,
      1,
    );
    await expect.poll(provider.disconnected).toBe(1);
    expect(provider.deadlines()).toHaveLength(1);
    expect(provider.deadlines()[0]?.milliseconds).toBe(60_000);
    expect(provider.deadlines()[0]?.stack).toContain("withResponseSignal");
    const edited = `${originalDraft}\n\nReview before implementing`;
    await launch.fillDraft(edited);
    expect(dashboard.claudeCalls()).toEqual([]);
    const outcome = await startAndSettle(page, dashboard, launch);
    expectClaudeAdHocDraft(
      dashboard,
      outcome,
      edited,
      "Open Dough · Ad hoc · Keep this work local Review before implementing",
    );
    expect(provider.calls).toHaveLength(1);
  });
});
