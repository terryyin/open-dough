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
  seedVoiceKey,
} from "../../dashboard/test-support/support/voicePage.ts";
import {
  openAISettingsControl,
  openVoiceDraft,
  recovered,
  removeSavedKey,
  saveKeyFromDialog,
  voiceBrowserOptions,
  originalDraft,
} from "../../dashboard/test-support/support/voiceRecovery.ts";
import {
  instructionProblems,
  instructionSetupRequired,
  instructionTranscriptionEndpoint,
} from "../../dashboard/src/instructionTranscription.ts";
const phone = { width: 390, height: 664 };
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

test("at phone size each failure and its actions are in view, and Retry recovers an upload that broke off", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  await page.setViewportSize(phone);
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  await page.route(
    `**${instructionTranscriptionEndpoint}`,
    (route) => route.abort("connectionreset"),
    { times: 1 },
  );
  await recordClip(launch);
  await recovered(dashboard, provider, launch, instructionProblems.network, 0);
  const alert = launch.dialog.getByRole("alert");
  await expect(alert).toBeInViewport({ ratio: 1 });
  await expect(retryControl(launch)).toBeInViewport({ ratio: 1 });

  await removeSavedKey(page, dashboard);
  await retryControl(launch).click();
  await expect(alert).toHaveText(instructionSetupRequired);
  await expect(alert).toBeInViewport({ ratio: 1 });
  await expect(retryControl(launch)).toBeInViewport({ ratio: 1 });
  await expect(openAISettingsControl(launch)).toBeInViewport({ ratio: 1 });

  seedVoiceKey(dashboard.home);
  provider.setText("Do not implement yet");
  await retryControl(launch).click();
  await expect(launch.draft).toHaveValue(
    `${originalDraft}\n\nDo not implement yet`,
  );
  await expect(alert).toHaveCount(0);
  await expect(retryControl(launch)).toHaveCount(0);
  expect(provider.calls).toHaveLength(1);
  expect(await openedMicrophoneTracks(page)).toBe(1);
});

test("at phone size a settings trip returns to the failure and its Retry in view", async ({
  page,
  dashboard,
  launchJourney,
}) => {
  await page.setViewportSize(phone);
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  await recordClip(launch, () => removeSavedKey(page, dashboard));
  await saveKeyFromDialog(launch);
  await expect(launch.draft).toBeFocused();
  await expect(launch.dialog.getByRole("alert")).toBeInViewport({ ratio: 1 });
  await expect(retryControl(launch)).toBeInViewport({ ratio: 1 });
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
  test("the deadline of a minute plus the recording ends held upstream work, then Retry adds the transcript and typed Start works", async ({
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
    const [allowed, ...others] = provider.deadlines();
    expect(others).toEqual([]);
    expect(allowed).toBeGreaterThan(60_000);
    expect(allowed).toBeLessThan(70_000);
    provider.release();
    await retryControl(launch).click();
    await expect(launch.draft).toHaveValue(
      `${originalDraft}\n\nDo not implement yet`,
    );
    expect(provider.deadlines()).toEqual([allowed, allowed]);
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
});
