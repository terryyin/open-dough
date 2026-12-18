import { chmodSync } from "node:fs";
import path from "node:path";
import {
  test,
  expect,
} from "../../dashboard/test-support/support/voiceTest.ts";
import { expectClaudeAdHocDraft } from "./claudeLaunchObservation.ts";
import { startAndSettle } from "../../dashboard/test-support/startSessionPage.ts";
import {
  observeMicrophone,
  recordClip,
  recordControl,
  voiceKey,
} from "../../dashboard/test-support/support/voicePage.ts";
import {
  openVoiceDraft,
  recovered,
  voiceBrowserOptions,
  originalDraft,
} from "../../dashboard/test-support/support/voiceRecovery.ts";
import {
  instructionProblems,
  instructionSetupRequired,
} from "../../dashboard/src/instructionTranscription.ts";
import {
  openAISaveEndpoint,
  openAIRemoveEndpoint,
} from "../../dashboard/src/openAIConfiguration.ts";
test.use({
  ...voiceBrowserOptions,
  extraEnv: async ({ provider }, use) => {
    await use({
      ...provider.extraEnv,
      OPENAI_API_KEY: "synthetic-environment-key-must-not-be-used",
    });
  },
});
test.beforeEach(async ({ page }) => {
  await observeMicrophone(page);
});

test("missing saved key never consumes an environment key and permits typed Start", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  const launch = await openVoiceDraft(page, dashboard, launchJourney, false);
  await recordControl(launch).click();
  await recovered(
    dashboard,
    provider,
    launch,
    instructionSetupRequired,
    0,
    false,
  );
  await expect(
    launch.dialog.getByRole("button", { name: "Open OpenAI settings" }),
  ).toBeVisible();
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
  expect(provider.calls).toHaveLength(0);
});

test("the same running server consumes a replacement afresh, and removal during capture makes no later provider call despite an environment key", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  await recordClip(launch);
  await expect(launch.draft).toHaveValue(
    `${originalDraft}\n\nDo not implement yet`,
  );
  expect(provider.calls[0]?.authorization).toBe(`Bearer ${voiceKey}`);
  const replacement = "synthetic-replacement-voice-key";
  const saved = await page.request.post(
    new URL(openAISaveEndpoint, dashboard.baseURL).href,
    {
      headers: { Origin: dashboard.origin },
      data: { apiKey: replacement },
    },
  );
  expect(saved.status()).toBe(200);
  await launch.fillDraft(originalDraft);
  provider.setText("Replacement operation only");
  await recordClip(launch);
  await expect(launch.draft).toHaveValue(
    `${originalDraft}\n\nReplacement operation only`,
  );
  expect(provider.calls.map((call) => call.authorization)).toEqual([
    `Bearer ${voiceKey}`,
    `Bearer ${replacement}`,
  ]);
  await launch.fillDraft(originalDraft);
  await recordClip(launch, async () => {
    const removed = await page.request.post(
      new URL(openAIRemoveEndpoint, dashboard.baseURL).href,
      {
        headers: { Origin: dashboard.origin },
        data: {},
      },
    );
    expect(removed.status()).toBe(200);
  });
  await recovered(dashboard, provider, launch, instructionSetupRequired, 2);
  expect(await launch.dialog.textContent()).not.toContain(replacement);
  expect(dashboard.output()).not.toContain(replacement);
  expect(dashboard.output()).not.toContain(
    "synthetic-environment-key-must-not-be-used",
  );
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

test("unreadable saved key before or during capture preserves the draft and supports one explicit retry", async ({
  page,
  dashboard,
  provider,
  launchJourney,
}) => {
  const launch = await openVoiceDraft(page, dashboard, launchJourney);
  const file = path.join(
    dashboard.home,
    ".open-dough/dashboard/credentials/openai.json",
  );
  chmodSync(file, 0o000);
  try {
    await recordControl(launch).click();
    await recovered(
      dashboard,
      provider,
      launch,
      instructionProblems.configuration,
      0,
      false,
    );
  } finally {
    chmodSync(file, 0o600);
  }
  try {
    await recordClip(launch, () => {
      chmodSync(file, 0o000);
    });
    await recovered(
      dashboard,
      provider,
      launch,
      instructionProblems.configuration,
      0,
    );
  } finally {
    chmodSync(file, 0o600);
  }
  provider.setText("Readable retry only");
  await recordClip(launch);
  await expect(launch.draft).toHaveValue(
    `${originalDraft}\n\nReadable retry only`,
  );
  expect(provider.calls).toHaveLength(1);
  expect(provider.calls[0]?.authorization).toBe(`Bearer ${voiceKey}`);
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
