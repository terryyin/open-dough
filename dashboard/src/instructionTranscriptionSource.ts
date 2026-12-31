import { openAIConfigurationEndpoint } from "./openAIConfiguration.ts";
import {
  instructionProblems,
  instructionRecordedMillisecondsHeader,
  instructionTranscriptionEndpoint,
  instructionTranscriptionFailed,
  safeInstructionProblem,
} from "./instructionTranscription.ts";

export type InstructionClip = {
  readonly audio: Blob;
  // From the recorder's start to Stop.
  readonly recordedMilliseconds: number;
};

export type TranscriptionAnswer =
  | { readonly text: string }
  | { readonly problem: string; readonly setupRequired?: boolean };

export type InstructionTranscriptionSource = {
  readonly configured: (signal: AbortSignal) => Promise<boolean>;
  readonly transcribe: (
    clip: InstructionClip,
    signal: AbortSignal,
  ) => Promise<TranscriptionAnswer>;
};

export const instructionTranscription: InstructionTranscriptionSource = {
  async configured(signal) {
    const response = await fetch(openAIConfigurationEndpoint, { signal });
    const configuration: unknown = await response.json();
    if (!response.ok) throw new Error(instructionProblems.configuration);
    return !(
      typeof configuration === "object" &&
      configuration !== null &&
      "configured" in configuration &&
      configuration.configured === false
    );
  },
  async transcribe(clip, signal) {
    const response = await fetch(instructionTranscriptionEndpoint, {
      method: "POST",
      headers: {
        [instructionRecordedMillisecondsHeader]: String(
          clip.recordedMilliseconds,
        ),
      },
      body: clip.audio,
      signal,
    });
    const answer: unknown = await response.json();
    if (typeof answer !== "object" || answer === null) {
      return { problem: instructionProblems.empty };
    }
    if (!response.ok) {
      return {
        problem: safeInstructionProblem(
          "error" in answer ? answer.error : undefined,
          instructionTranscriptionFailed,
        ),
        setupRequired:
          "setupRequired" in answer && answer.setupRequired === true,
      };
    }
    return "text" in answer &&
      typeof answer.text === "string" &&
      answer.text.trim()
      ? { text: answer.text }
      : { problem: instructionProblems.empty };
  },
};
