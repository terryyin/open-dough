import { expect, test } from "vitest";
import { instructionProblems } from "../../src/instructionTranscription.ts";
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
) {
  voice.transcribe.mockResolvedValueOnce({
    problem: instructionProblems.network,
  });
  await voice.field.fill(originalDraft);
  await voice.recordClip(capture);
  await offersRetry(voice, instructionProblems.network);
  await expect.element(voice.field).toHaveValue(originalDraft);
}

const sentClips = (voice: InstructionVoice) =>
  voice.transcribe.mock.calls.map(([audio]) => audio);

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

  await expect
    .element(voice.field)
    .toHaveValue(`${originalDraft}\n\nDo not implement yet`);
  await voice.ready();
  await expect.element(voice.problem).not.toBeInTheDocument();
  await offersNoRetry(voice);
  const [first, second, ...more] = sentClips(voice);
  expect(first?.size).toBeGreaterThan(0);
  expect(second).toBe(first);
  expect(more).toEqual([]);
  expect(capture.getUserMedia).toHaveBeenCalledTimes(1);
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
  await expect
    .element(voice.field)
    .toHaveValue(`${originalDraft}\n\nDo not implement yet`);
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
  await expect
    .element(voice.field)
    .toHaveValue(`${typed}\n\nDo not implement yet`);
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
  await expect
    .element(voice.field)
    .toHaveValue(`${originalDraft}\n\nDo not implement yet`);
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
