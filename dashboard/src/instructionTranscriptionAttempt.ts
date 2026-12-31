import type {
  InstructionTranscriptionSource,
  TranscriptionAnswer,
} from "./instructionTranscriptionSource.ts";
import {
  instructionProblems,
  safeInstructionProblem,
} from "./instructionTranscription.ts";

export type InstructionClip = {
  readonly audio: Blob;
  // From the recorder's start to Stop.
  readonly recordedMilliseconds: number;
};

// One attempt to turn a completed clip into text. It needs no microphone and
// always settles with the transcript or a problem that is safe to show.
export async function attemptInstructionTranscription(
  source: InstructionTranscriptionSource,
  clip: InstructionClip,
  signal: AbortSignal,
): Promise<TranscriptionAnswer> {
  try {
    const answer = await source.transcribe(clip.audio, signal);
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
