import { expect, test } from "vitest";
import {
  instructionProblems,
  instructionSetupRequired,
} from "../../src/instructionTranscription.ts";
import { hold } from "./launch-host-options-page.ts";
import {
  audioInput,
  mountInstructionVoice,
  originalDraft,
} from "./instruction-voice-page.ts";

type InstructionVoice = Awaited<ReturnType<typeof mountInstructionVoice>>;

async function offersRetry(voice: InstructionVoice, message: string) {
  await expect.element(voice.problem).toHaveTextContent(message);
  await expect.element(voice.retry).toBeEnabled();
  await expect.element(voice.recordingKept).toBeVisible();
  await voice.ready();
}

async function offersNoRetry(voice: InstructionVoice) {
  await expect.element(voice.retry).not.toBeInTheDocument();
  await expect.element(voice.recordingKept).not.toBeInTheDocument();
}

async function failsToTranscribe(
  voice: InstructionVoice,
  capture: ReturnType<typeof audioInput>,
  failure: { problem: string; setupRequired?: boolean } = {
    problem: instructionProblems.network,
  },
) {
  voice.transcribe.mockResolvedValueOnce(failure);
  await voice.field.fill(originalDraft);
  await voice.recordClip(capture);
  await offersRetry(voice, failure.problem);
  await expect.element(voice.field).toHaveValue(originalDraft);
}

async function addsTranscriptAfter(voice: InstructionVoice, draft: string) {
  await expect
    .element(voice.field)
    .toHaveValue(`${draft}\n\nDo not implement yet`);
}

const sentClips = (voice: InstructionVoice) =>
  voice.transcribe.mock.calls.map(([clip]) => clip.audio);

test("Retry sends the kept clip without the microphone and adds its transcript once", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  expect(capture.tracks().map((track) => track.readyState)).toEqual(["ended"]);

  const held = hold<{ text: string }>();
  voice.transcribe.mockReturnValueOnce(held.answer);
  await voice.retry.click();
  await expect.element(voice.status).toHaveTextContent("Transcribing…");
  await expect.element(voice.problem).not.toBeInTheDocument();
  await offersNoRetry(voice);
  await expect.element(voice.record).toBeDisabled();
  await expect.element(voice.start).toBeDisabled();
  held.resolve({ text: "Do not implement yet" });

  await addsTranscriptAfter(voice, originalDraft);
  await voice.ready();
  await expect.element(voice.problem).not.toBeInTheDocument();
  await offersNoRetry(voice);
  const [first, second, ...more] = sentClips(voice);
  expect(first?.size).toBeGreaterThan(0);
  expect(second).toBe(first);
  expect(more).toEqual([]);
  expect(capture.getUserMedia).toHaveBeenCalledTimes(1);
});

test("each attempt states how long the clip was recorded", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  await voice.retry.click();
  await addsTranscriptAfter(voice, originalDraft);
  const [first, second, ...more] = voice.transcribe.mock.calls.map(
    ([clip]) => clip.recordedMilliseconds,
  );
  expect(first).toBeGreaterThan(0);
  expect(second).toBe(first);
  expect(more).toEqual([]);
});

test("a retry that meets another failure offers Retry again with that failure's message", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);

  voice.transcribe.mockResolvedValueOnce({
    problem: instructionProblems.rateLimit,
  });
  await voice.retry.click();
  await offersRetry(voice, instructionProblems.rateLimit);
  await expect.element(voice.field).toHaveValue(originalDraft);

  await voice.retry.click();
  await addsTranscriptAfter(voice, originalDraft);
  await offersNoRetry(voice);
  const clips = sentClips(voice);
  expect(clips).toHaveLength(3);
  expect(new Set(clips).size).toBe(1);
  expect(capture.getUserMedia).toHaveBeenCalledTimes(1);
});

test("text typed while the clip waits comes before the retried transcript", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  const typed = `${originalDraft}\n\nFirst check the tests`;
  await voice.field.fill(typed);
  await voice.retry.click();
  await addsTranscriptAfter(voice, typed);
  expect(capture.getUserMedia).toHaveBeenCalledTimes(1);
});

test("a new recording that never starts leaves the waiting clip to retry", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  capture.getUserMedia.mockRejectedValueOnce(
    new DOMException("refused", "NotAllowedError"),
  );
  await voice.record.click();
  await offersRetry(voice, instructionProblems.permission);
  await voice.retry.click();
  await addsTranscriptAfter(voice, originalDraft);
  const [first, second] = sentClips(voice);
  expect(second).toBe(first);
});

test("a recording that captured no audio offers no Retry", async () => {
  const capture = audioInput();
  capture.captureNoAudio();
  const voice = await mountInstructionVoice();
  await voice.begin();
  await voice.stop.click();
  await expect
    .element(voice.problem)
    .toHaveTextContent(instructionProblems.noAudio);
  await offersNoRetry(voice);
});

test("a new recording replaces the waiting clip and only its transcript is added", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  await voice.begin();
  await offersNoRetry(voice);
  await capture.recordedAudio();
  await voice.stop.click();
  await addsTranscriptAfter(voice, originalDraft);
  await voice.ready();
  await expect.element(voice.problem).not.toBeInTheDocument();
  await offersNoRetry(voice);
  const [first, second, ...more] = sentClips(voice);
  expect(second?.size).toBeGreaterThan(0);
  expect(second).not.toBe(first);
  expect(more).toEqual([]);
});

test("when the replacing recording fails too, Retry sends that newer clip", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  await failsToTranscribe(voice, capture);
  await voice.retry.click();
  await addsTranscriptAfter(voice, originalDraft);
  const [first, second, third] = sentClips(voice);
  expect(second).not.toBe(first);
  expect(third).toBe(second);
});

test("a settings trip for a missing key returns to the same draft and clip", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture, {
    problem: instructionSetupRequired,
    setupRequired: true,
  });
  await voice.settings.click();
  await expect.element(voice.dialog).not.toBeInTheDocument();
  expect(voice.openSettings).toHaveBeenCalledTimes(1);

  voice.openSettings.mock.calls[0]?.[0]();
  await expect.element(voice.field).toHaveFocus();
  await expect.element(voice.field).toHaveValue(originalDraft);
  await expect.element(voice.settings).toBeEnabled();
  await offersRetry(voice, instructionSetupRequired);
  await voice.retry.click();
  await addsTranscriptAfter(voice, originalDraft);
  await offersNoRetry(voice);
  const [first, second] = sentClips(voice);
  expect(second).toBe(first);
  expect(capture.getUserMedia).toHaveBeenCalledTimes(1);
});

test("cancelling drops the waiting clip with the draft", async () => {
  const capture = audioInput();
  const voice = await mountInstructionVoice();
  await failsToTranscribe(voice, capture);
  await voice.cancel.click();
  await expect.element(voice.dialog).not.toBeInTheDocument();
  await voice.action.click();
  await expect.element(voice.field).toHaveValue("");
  await voice.ready();
  await expect.element(voice.problem).not.toBeInTheDocument();
  await offersNoRetry(voice);
  expect(sentClips(voice)).toHaveLength(1);
});
