// How long the browser waits for one dictated clip's transcript.
import { expect, onTestFinished, test, vi } from "vitest";
import {
  instructionProblems,
  instructionTranscriptionAllowance,
} from "../../src/instructionTranscription.ts";
import { hold } from "./launch-host-options-page.ts";
import {
  audioInput,
  mountInstructionVoice,
  originalDraft,
} from "./instruction-voice-page.ts";

// The timers of a minute or more that the page sets, and whether each is over.
function longTimers() {
  const set = vi.spyOn(globalThis, "setTimeout");
  const cleared = vi.spyOn(globalThis, "clearTimeout");
  onTestFinished(() => {
    set.mockRestore();
    cleared.mockRestore();
  });
  return () =>
    set.mock.calls.flatMap(([end, wait = 0], call) => {
      const id: unknown = set.mock.results[call]?.value;
      return wait >= 60_000
        ? [{ end, wait, cleared: cleared.mock.calls.some(([of]) => of === id) }]
        : [];
    });
}

// A clip was sent and its answer is held. The held answer does not heed its
// signal, so only the attempt can end the wait.
async function awaitsAnswer() {
  const timers = longTimers();
  const voice = await mountInstructionVoice();
  const held = hold<{ text: string }>();
  voice.transcribe.mockReturnValueOnce(held.answer);
  await voice.field.fill(originalDraft);
  await voice.recordClip(audioInput());
  await expect.poll(() => voice.transcribe.mock.calls.length).toBe(1);
  const [clip, signal] = voice.transcribe.mock.calls[0] ?? [];
  const wait = instructionTranscriptionAllowance(
    clip?.recordedMilliseconds ?? 0,
  );
  const allowanceEnds = async () => {
    timers()[0]?.end();
    await expect
      .element(voice.problem)
      .toHaveTextContent(instructionProblems.timeout);
  };
  return { voice, timers, held, signal, wait, allowanceEnds };
}

test("an attempt with no answer ends when its allowance does and offers Retry", async () => {
  const { voice, timers, signal, wait, allowanceEnds } = await awaitsAnswer();
  expect(timers()).toMatchObject([{ wait, cleared: false }]);
  expect(signal?.aborted).toBe(false);

  await allowanceEnds();
  await expect.element(voice.recordingKept).toBeVisible();
  await expect.element(voice.retry).toBeEnabled();
  await voice.ready();
  expect(signal?.aborted).toBe(true);
});

test("an answer after the allowance adds nothing", async () => {
  const { voice, held, allowanceEnds } = await awaitsAnswer();
  await allowanceEnds();
  held.resolve({ text: "Too late" });
  await held.answer;
  await voice.retry.click();
  await expect
    .element(voice.field)
    .toHaveValue(`${originalDraft}\n\nDo not implement yet`);
});

test("a retry is allowed the whole wait again", async () => {
  const { voice, timers, wait, allowanceEnds } = await awaitsAnswer();
  await allowanceEnds();
  await voice.retry.click();
  await expect.poll(timers).toMatchObject([{ wait }, { wait }]);
});

test("cancelling an attempt leaves no wait behind", async () => {
  const { voice, timers } = await awaitsAnswer();
  await voice.cancel.click();
  await expect.element(voice.dialog).not.toBeInTheDocument();
  expect(timers()).toMatchObject([{ cleared: true }]);
});

test("a transcribed clip leaves no wait behind", async () => {
  const timers = longTimers();
  const voice = await mountInstructionVoice();
  await voice.recordClip(audioInput());
  await expect.element(voice.field).toHaveValue("Do not implement yet");
  expect(timers()).toMatchObject([{ cleared: true }]);
});
