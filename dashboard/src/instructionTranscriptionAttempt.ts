import type {
  InstructionClip,
  InstructionTranscriptionSource,
  TranscriptionAnswer,
} from "./instructionTranscriptionSource.ts";
import {
  instructionProblems,
  instructionTranscriptionAllowance,
  safeInstructionProblem,
} from "./instructionTranscription.ts";

// One attempt to turn a completed clip into text. It needs no microphone and
// settles with the transcript or a problem that is safe to show, no later than
// the clip's allowance. The caller aborts the signal when it gives the attempt
// up, after a failure included; an attempt given up earlier is owed no answer.
export function attemptInstructionTranscription(
  source: InstructionTranscriptionSource,
  clip: InstructionClip,
  signal: AbortSignal,
): Promise<TranscriptionAnswer> {
  return new Promise((settle) => {
    const allowance = setTimeout(() => {
      settle({ problem: instructionProblems.timeout });
    }, instructionTranscriptionAllowance(clip.recordedMilliseconds));
    const stopWaiting = () => {
      clearTimeout(allowance);
    };
    signal.addEventListener("abort", stopWaiting, { once: true });
    void sourceAnswer(source, clip, signal).then((answer) => {
      stopWaiting();
      settle(answer);
    });
  });
}

// Never rejects: a source that throws has failed with a problem too.
async function sourceAnswer(
  source: InstructionTranscriptionSource,
  clip: InstructionClip,
  signal: AbortSignal,
): Promise<TranscriptionAnswer> {
  try {
    const answer = await source.transcribe(clip, signal);
    return "problem" in answer
      ? { ...answer, problem: safeProblem(answer.problem) }
      : answer;
  } catch (error) {
    return {
      problem: safeProblem(error instanceof Error ? error.message : undefined),
    };
  }
}

function safeProblem(message: unknown) {
  return safeInstructionProblem(message, instructionProblems.network);
}
