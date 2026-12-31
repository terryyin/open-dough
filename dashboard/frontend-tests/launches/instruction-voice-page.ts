import { createElement, useState } from "react";
import { expect, onTestFinished, vi } from "vitest";
import { page, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { unattachedPolicyOf } from "../../src/agentLaunch.ts";
import { LaunchDialog } from "../../src/LaunchDialog.tsx";
import type { LaunchDialogProps } from "../../src/LaunchDialogProps.ts";
import type { InstructionTranscriptionSource } from "../../src/instructionTranscriptionSource.ts";
import { SettingsNavigation } from "../../src/settingsNavigation.ts";
import { unattachedSession } from "../../src/UnattachedSessionPolicy.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";

export const originalDraft = "Keep this work local";
const recordPrompt = "Recording… Stop recording when you are finished.";

export function audioInput() {
  const audio = new AudioContext();
  const destination = audio.createMediaStreamDestination();
  const tone = audio.createOscillator();
  tone.connect(destination);
  tone.start();
  const streams: MediaStream[] = [];
  const openStream = async () => {
    await audio.resume();
    const stream = destination.stream.clone();
    streams.push(stream);
    return stream;
  };
  const getUserMedia = vi
    .spyOn(navigator.mediaDevices, "getUserMedia")
    .mockImplementation(openStream);
  const format = vi.spyOn(MediaRecorder, "isTypeSupported");
  const recording = vi.spyOn(MediaRecorder.prototype, "start");
  const captureNoAudio = () => {
    const prototype = MediaRecorder.prototype;
    const dataHandlerDescriptor = Object.getOwnPropertyDescriptor(
      prototype,
      "ondataavailable",
    );
    if (!dataHandlerDescriptor?.set) {
      throw new Error("MediaRecorder has no data handler setter.");
    }
    const dataHandler = vi
      .spyOn(prototype, "ondataavailable", "set")
      .mockImplementation(function (this: MediaRecorder, handler) {
        dataHandlerDescriptor.set?.call(
          this,
          handler &&
            ((event: BlobEvent) => {
              handler.call(
                this,
                new BlobEvent(event.type, {
                  data: new Blob(),
                  timecode: event.timecode,
                }),
              );
            }),
        );
      });
    const restore = () => {
      dataHandler.mockRestore();
    };
    onTestFinished(restore);
    return restore;
  };
  const recordedAudio = async () => {
    let bytes = 0;
    const recorder = recording.mock.contexts.at(-1);
    if (recorder instanceof MediaRecorder) {
      recorder.addEventListener("dataavailable", (event) => {
        bytes += event.data.size;
      });
    }
    await expect.poll(() => bytes).toBeGreaterThan(0);
  };
  const tracks = () => streams.flatMap((stream) => stream.getTracks());
  onTestFinished(async () => {
    getUserMedia.mockRestore();
    format.mockRestore();
    recording.mockRestore();
    tracks().forEach((track) => {
      track.stop();
    });
    await audio.close();
  });
  return {
    getUserMedia,
    format,
    tracks,
    openStream,
    recordedAudio,
    captureNoAudio,
  };
}

// The browser reports a dialog's close in a later task; no one is back from
// settings before it.
export async function leavesForSettings(dialog: Locator, settings: Locator) {
  const closed = new Promise((report) => {
    dialog.element().addEventListener("close", report, { once: true });
  });
  await settings.click();
  await closed;
  await expect.element(dialog).not.toBeInTheDocument();
}

export async function mountInstructionVoice() {
  const transcribe = vi
    .fn<InstructionTranscriptionSource["transcribe"]>()
    .mockResolvedValue({ text: "Do not implement yet" });
  const transcription: InstructionTranscriptionSource = {
    configured: () => Promise.resolve(true),
    transcribe,
  };
  const openSettings = vi.fn<(onReturn: () => void) => void>();
  const send = vi.fn<LaunchDialogProps["onStart"]>().mockResolvedValue(true);
  const project = makeMe.aPublishedSource.openDough.please();
  const fieldLabel = "Instruction (optional)";
  const session = unattachedSession({
    policy: unattachedPolicyOf({}),
    onPolicy: vi.fn(),
    offer: "offered",
  });
  const hostOptions = makeMe.aLaunchHostOptions.with({ models: [] }).please();
  const readOptions = () => Promise.resolve(hostOptions);
  function Launcher() {
    const [open, setOpen] = useState(true);
    return [
      createElement(
        "button",
        {
          key: "trigger",
          onClick: () => {
            setOpen(true);
          },
        },
        "Open launch",
      ),
      open
        ? createElement(LaunchDialog, {
            key: "dialog",
            sourceId: project.id,
            projectContext: true,
            readOptions,
            transcription,
            host: "claude",
            heading: `Start a session in ${project.label}`,
            description: "Start a background session.",
            fieldLabel,
            session,
            onStart: send,
            onClose: () => {
              setOpen(false);
            },
          })
        : null,
    ];
  }
  await mountComponent(
    createElement(
      SettingsNavigation.Provider,
      { value: openSettings },
      createElement(Launcher),
    ),
  );
  const action = page.getByRole("button", { name: "Open launch" });
  const form = launchDialog();
  const inDialog = form.dialog;
  const status = inDialog.getByRole("status");
  const field = inDialog.getByRole("textbox", { name: fieldLabel });
  const record = inDialog.getByRole("button", { name: "Record", exact: true });
  const stop = inDialog.getByRole("button", {
    name: "Stop recording",
    exact: true,
  });
  const begin = async () => {
    await record.click();
    await expect.element(status).toHaveTextContent(recordPrompt);
    await expect.element(form.start).toBeDisabled();
    await expect.element(field).toHaveAttribute("readonly");
  };
  const candidate = inDialog.getByRole("textbox", {
    name: "Transcript to shorten",
  });
  const add = inDialog.getByRole("button", {
    name: "Add transcript",
    exact: true,
  });
  const problem = inDialog.getByRole("alert");
  const retry = inDialog.getByRole("button", { name: "Retry", exact: true });
  const recordingKept = inDialog.getByText("Your recording is kept.", {
    exact: true,
  });
  const settings = inDialog.getByRole("button", {
    name: "Open OpenAI settings",
    exact: true,
  });
  const recordClip = async (capture: ReturnType<typeof audioInput>) => {
    await begin();
    await capture.recordedAudio();
    await stop.click();
  };
  const ready = async () => {
    await expect
      .element(status)
      .toHaveTextContent("Dictate, then review or edit the text before Start.");
    await expect.element(field).not.toHaveAttribute("readonly");
    await expect.element(form.start).toBeEnabled();
    await expect.element(record).toBeEnabled();
    await expect.element(stop).toBeDisabled();
  };
  return {
    ...form,
    action,
    status,
    field,
    record,
    stop,
    begin,
    candidate,
    add,
    problem,
    retry,
    recordingKept,
    settings,
    openSettings,
    recordClip,
    ready,
    send,
    transcribe,
  };
}
