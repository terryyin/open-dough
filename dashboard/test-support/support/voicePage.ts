import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import type { LaunchDialog } from "./launchDialog.ts";
import { apiKey, save, status } from "./openAISettingsPage.ts";
import { settings, back } from "./systemSettingsPage.ts";

export const voiceKey = "synthetic-saved-voice-key";

export function seedVoiceKey(home: string) {
  const credential = path.join(
    home,
    ".open-dough/dashboard/credentials/openai.json",
  );
  mkdirSync(path.dirname(credential), { recursive: true, mode: 0o700 });
  writeFileSync(credential, `${JSON.stringify({ apiKey: voiceKey })}\n`, {
    mode: 0o600,
  });
}

export async function saveVoiceKey(page: Page) {
  await settings(page).click();
  await saveKeyAndGoBack(page);
}

// From System settings already open, however the developer reached them.
export async function saveKeyAndGoBack(page: Page) {
  await apiKey(page).fill(voiceKey);
  await save(page).click();
  await expect(status(page)).toHaveText("API key: Configured");
  await back(page).click();
}

export async function observeMicrophone(page: Page) {
  await page.addInitScript(() => {
    const voice = {
      tracks: [] as MediaStreamTrack[],
      bytes: 0,
      requests: [] as AbortSignal[],
      holdPermission: false,
      grant: undefined as (() => void) | undefined,
    };
    Object.assign(window, { voiceObservation: voice });
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      let requested = constraints;
      if (constraints?.audio) {
        // Chromium's default fake input still queries the Mac's real default
        // microphone parameters. Select its independent synthetic device,
        // keeping native capture, tracks, and MediaRecorder throughout.
        const devices = await navigator.mediaDevices.enumerateDevices();
        const input = devices.find(
          (device) =>
            device.kind === "audioinput" &&
            device.label === "Fake Audio Input 1",
        );
        if (input === undefined)
          throw new Error("The fake microphone is missing.");
        const audio =
          typeof constraints.audio === "object" ? constraints.audio : {};
        requested = {
          ...constraints,
          audio: {
            ...audio,
            deviceId: audio.deviceId ?? { exact: input.deviceId },
          },
        };
      }
      const stream = await get(requested);
      voice.tracks.push(...stream.getTracks());
      if (voice.holdPermission) {
        await new Promise<void>((resolve) => {
          voice.grant = resolve;
        });
      }
      return stream;
    };
    // The observer invokes this captured native method only with the actual
    // recording instance via .call(this), preserving its required receiver.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const start = MediaRecorder.prototype.start;
    MediaRecorder.prototype.start = function (timeslice) {
      this.addEventListener("dataavailable", (event) => {
        voice.bytes += event.data.size;
      });
      start.call(this, timeslice);
    };
    const delivery = {
      hold: false,
      ready: false,
      consumed: false,
      release: undefined as (() => void) | undefined,
    };
    Object.assign(window, { voiceDelivery: delivery });
    const fetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const requestURL = new URL(
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url,
        window.location.href,
      );
      if (
        requestURL.pathname === "/__instruction-transcription" &&
        init?.signal
      ) {
        voice.requests.push(init.signal);
      }
      const response = await fetch(input, init);
      if (
        requestURL.pathname === "/__instruction-transcription" &&
        delivery.hold
      ) {
        // Wait for the real local/provider response to arrive in full, then
        // delay only its delivery to the caller. No transcript is supplied here.
        const bytes = await response.arrayBuffer();
        const completed = new Response(bytes, {
          status: response.status,
          headers: response.headers,
        });
        const json = completed.json.bind(completed);
        completed.json = async () => {
          const value: unknown = await json();
          delivery.consumed = true;
          return value;
        };
        delivery.ready = true;
        await new Promise<void>((resolve) => {
          delivery.release = resolve;
        });
        return completed;
      }
      return response;
    };
  });
}

// The draft's Record control; a press it refuses captures nothing.
export const recordControl = (launch: LaunchDialog) =>
  launch.dialog.getByRole("button", { name: "Record", exact: true });

// Offered with a failure only while a recorded clip waits to be sent again.
export const retryControl = (launch: LaunchDialog) =>
  launch.dialog.getByRole("button", { name: "Retry", exact: true });

export const openedMicrophoneTracks = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          voiceObservation: { tracks: MediaStreamTrack[] };
        }
      ).voiceObservation.tracks.length,
  );

export async function recordClip(
  launch: LaunchDialog,
  beforeStop?: () => void | Promise<void>,
) {
  const { page, dialog } = launch;
  const before = await page.evaluate(
    () =>
      (window as unknown as { voiceObservation: { bytes: number } })
        .voiceObservation.bytes,
  );
  await recordControl(launch).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Recording… Stop recording when you are finished.",
  );
  await launch.expectStartEnabled(false);
  await expect(launch.draft).toHaveAttribute("readonly", "");
  await page.waitForFunction(
    (previous) =>
      (window as unknown as { voiceObservation: { bytes: number } })
        .voiceObservation.bytes > previous,
    before,
  );
  await beforeStop?.();
  await dialog
    .getByRole("button", { name: "Stop recording", exact: true })
    .click();
  await expect.poll(() => stoppedTracks(page)).toBe(true);
}

export function stoppedTracks(page: Page) {
  return page.evaluate(() => {
    const tracks = (
      window as unknown as { voiceObservation: { tracks: MediaStreamTrack[] } }
    ).voiceObservation.tracks;
    return (
      tracks.length > 0 && tracks.every((track) => track.readyState === "ended")
    );
  });
}

export async function holdMicrophonePermission(page: Page) {
  await page.evaluate(() => {
    (
      window as unknown as { voiceObservation: { holdPermission: boolean } }
    ).voiceObservation.holdPermission = true;
  });
  return {
    requested: () =>
      page.waitForFunction(() =>
        Boolean(
          (window as unknown as { voiceObservation: { grant?: () => void } })
            .voiceObservation.grant,
        ),
      ),
    grant: () =>
      page.evaluate(() => {
        (
          window as unknown as { voiceObservation: { grant?: () => void } }
        ).voiceObservation.grant?.();
      }),
  };
}

export async function holdCompletedVoiceResponse(page: Page) {
  await page.evaluate(() => {
    (
      window as unknown as { voiceDelivery: { hold: boolean } }
    ).voiceDelivery.hold = true;
  });
  return {
    ready: () =>
      page.waitForFunction(
        () =>
          (window as unknown as { voiceDelivery: { ready: boolean } })
            .voiceDelivery.ready,
      ),
    release: async () => {
      await page.evaluate(() => {
        (
          window as unknown as { voiceDelivery: { release?: () => void } }
        ).voiceDelivery.release?.();
      });
      await page.waitForFunction(
        () =>
          (window as unknown as { voiceDelivery: { consumed: boolean } })
            .voiceDelivery.consumed,
      );
    },
  };
}
