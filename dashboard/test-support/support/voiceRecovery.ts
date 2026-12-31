import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { dashboardBrowserArgs } from "./browserArgs.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import type { voiceProvider } from "./voiceProvider.ts";
import type { LaunchJourney } from "../launchJourney.ts";
import { openAIRemoveEndpoint } from "../../src/openAIConfiguration.ts";
import { openTakenBacklog } from "../launchStoryCardPage.ts";
import { openProjectLaunch } from "../startSessionPage.ts";
import type { LaunchDialog } from "./launchDialog.ts";
import { settingsHeading } from "./systemSettingsPage.ts";
import {
  openedMicrophoneTracks,
  recordControl,
  saveKeyAndGoBack,
  seedVoiceKey,
  stoppedTracks,
  voiceKey,
} from "./voicePage.ts";

export const originalDraft = "Keep this work local";
// Every voice journey takes one of these objects: `launchOptions` is a
// worker-scoped option, so literal copies would be worker populations that
// never share a worker (./pageTest.ts says why). A frontend journey takes
// the browser's microphone alone; a journey against dashboardServer also
// names the execution checkout it serves.
export const microphoneBrowserOptions = {
  permissions: ["microphone"],
  launchOptions: {
    args: [
      ...dashboardBrowserArgs,
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
};
export const voiceBrowserOptions = {
  projectFolders: ["open-dough"],
  ...microphoneBrowserOptions,
};

export async function openVoiceDraft(
  page: Page,
  dashboard: DashboardServer,
  journey: LaunchJourney,
  configure = true,
) {
  if (configure) seedVoiceKey(dashboard.home);
  await openTakenBacklog(page, journey);
  const launch = await openProjectLaunch(page, "Open Dough");
  await launch.fillDraft(originalDraft);
  return launch;
}

// The saved key removed as another page's settings would, behind the open
// dialog.
export async function removeSavedKey(page: Page, dashboard: DashboardServer) {
  const removed = await page.request.post(
    new URL(openAIRemoveEndpoint, dashboard.baseURL).href,
    { headers: { Origin: dashboard.origin }, data: {} },
  );
  expect(removed.status()).toBe(200);
}

// Offered with a failure that a saved key would resolve.
export const openAISettingsControl = (launch: LaunchDialog) =>
  launch.dialog.getByRole("button", { name: "Open OpenAI settings" });

// The settings trip that failure asks for: out of the dialog, the key saved in
// System settings, and back to the dialog.
export async function saveKeyFromDialog(launch: LaunchDialog) {
  await openAISettingsControl(launch).click();
  await expect(settingsHeading(launch.page)).toBeVisible();
  await saveKeyAndGoBack(launch.page);
  await launch.expectShown();
}

// The dialog after a failed recording: `message` alerts, the original draft
// stays editable, Start and Record are offered again, and the microphone is
// released, its transcription request aborted when the clip was `captured`,
// or never opened otherwise. No private diagnostic reaches the dialog.
export async function recoveredDialog(
  launch: LaunchDialog,
  message: string,
  captured = true,
) {
  const { page, dialog } = launch;
  await expect(dialog.getByRole("alert")).toHaveText(message);
  await expect(launch.draft).toHaveValue(originalDraft);
  await expect(launch.draft).toBeEditable();
  await launch.expectStartEnabled();
  await expect(recordControl(launch)).toBeEnabled();
  await expect(
    dialog.getByRole("button", { name: "Stop recording", exact: true }),
  ).toBeDisabled();
  await expect(dialog.getByRole("status")).toHaveText(
    "Dictate, then review or edit the text before Start.",
  );
  if (captured) {
    expect(await stoppedTracks(page)).toBe(true);
    expect(
      await page.evaluate(
        () =>
          (
            window as unknown as {
              voiceObservation: { requests: AbortSignal[] };
            }
          ).voiceObservation.requests.at(-1)?.aborted,
      ),
    ).toBe(true);
  } else expect(await openedMicrophoneTracks(page)).toBe(0);
  expect(await dialog.textContent()).not.toContain(voiceKey);
  expect(await dialog.textContent()).not.toContain(
    "private-provider-diagnostic",
  );
}

// The recovered dialog, with nothing transcribed beyond `calls`, launched or
// written to GitHub, and no key or diagnostic in the server's output. Each
// caller's later count of provider calls observes that the recovered
// operation stays quiet.
export async function recovered(
  dashboard: DashboardServer,
  provider: Awaited<ReturnType<typeof voiceProvider>>,
  launch: LaunchDialog,
  message: string,
  calls: number,
  captured = true,
) {
  await recoveredDialog(launch, message, captured);
  expect(provider.calls).toHaveLength(calls);
  expect(dashboard.claudeCalls()).toEqual([]);
  expect(
    dashboard
      .ghCalls()
      .some((call) => call.includes("POST") || call.includes("PATCH")),
  ).toBe(false);
  expect(dashboard.output()).not.toContain(voiceKey);
  expect(dashboard.output()).not.toContain("private-provider-diagnostic");
}
