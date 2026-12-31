import { useEffect, useRef, useState } from "react";
import type { InstructionTranscriptionSource } from "./instructionTranscriptionSource.ts";
import {
  attemptInstructionTranscription,
  type InstructionClip,
} from "./instructionTranscriptionAttempt.ts";
import {
  instructionAudioLimitBytes,
  instructionRecordingTypes,
  instructionSetupRequired,
  instructionRecordingTooLarge,
  instructionProblems,
  microphoneProblem,
} from "./instructionTranscription.ts";

type Phase = "ready" | "permission" | "recording" | "transcribing";
const recordingStatus = {
  ready: undefined,
  permission: "Waiting for microphone permission…",
  recording: "Recording… Stop recording when you are finished.",
  transcribing: "Transcribing…",
};
type Operation = {
  controller: AbortController;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  // Set only by an explicit Stop.
  stoppedAt?: number;
};

export function useInstructionRecording(
  source: InstructionTranscriptionSource,
  append: (text: string) => void,
) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [problem, setProblem] = useState<string>();
  const [setupRequired, setSetupRequired] = useState(false);
  // The completed clip whose transcript is still owed. Memory only.
  const [waiting, setWaiting] = useState<InstructionClip>();
  const operation = useRef<Operation | undefined>(undefined);
  const release = (own: Operation) => {
    own.stream?.getTracks().forEach((track) => {
      track.stop();
    });
  };
  const cancel = () => {
    const own = operation.current;
    operation.current = undefined;
    if (!own) {
      return;
    }
    own.controller.abort();
    if (own.recorder?.state === "recording") {
      own.recorder.stop();
    }
    release(own);
  };
  useEffect(() => cancel, []);

  const current = (own: Operation) => operation.current === own;
  const begin = (first: Phase) => {
    if (operation.current) {
      return undefined;
    }
    const own: Operation = { controller: new AbortController() };
    operation.current = own;
    setProblem(undefined);
    setSetupRequired(false);
    setPhase(first);
    return own;
  };
  const failed = (own: Operation, message: string) => {
    if (!current(own)) {
      return;
    }
    cancel();
    setPhase("ready");
    setProblem(message);
  };
  const transcribe = async (own: Operation, clip: InstructionClip) => {
    const answer = await attemptInstructionTranscription(
      source,
      clip,
      own.controller.signal,
    );
    if (!current(own)) {
      return;
    }
    if ("problem" in answer) {
      if (answer.setupRequired) setSetupRequired(true);
      failed(own, answer.problem);
      return;
    }
    operation.current = undefined;
    setPhase("ready");
    setWaiting(undefined);
    append(answer.text);
  };

  async function record() {
    const own = begin("permission");
    if (!own) {
      return;
    }
    let readingConfiguration = true;
    try {
      const configured = await source.configured(own.controller.signal);
      if (!current(own)) {
        return;
      }
      if (!configured) {
        setSetupRequired(true);
        failed(own, instructionSetupRequired);
        return;
      }
      readingConfiguration = false;
      // DOM declarations assume this capability exists; older browsers and
      // insecure contexts may omit it at runtime.
      const mediaDevices = (
        navigator as { readonly mediaDevices?: Partial<MediaDevices> }
      ).mediaDevices;
      if (!mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw new Error(instructionProblems.unavailable);
      }
      const mimeType = instructionRecordingTypes.find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) {
        throw new Error(instructionProblems.format);
      }
      const stream = await mediaDevices.getUserMedia({ audio: true });
      own.stream = stream;
      if (!current(own)) {
        release(own);
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType });
      own.recorder = recorder;
      const chunks: Blob[] = [];
      let bytes = 0;
      recorder.ondataavailable = (event) => {
        if (!current(own)) {
          return;
        }
        bytes += event.data.size;
        if (bytes > instructionAudioLimitBytes) {
          failed(own, instructionRecordingTooLarge);
        } else {
          chunks.push(event.data);
        }
      };
      recorder.onerror = () => {
        failed(
          own,
          "Microphone recording failed. Retry explicitly or type the instruction.",
        );
      };
      recorder.onstop = () => {
        release(own);
        if (!current(own)) {
          return;
        }
        if (own.stoppedAt === undefined) {
          failed(
            own,
            "Microphone recording ended before Stop. Retry explicitly or type the instruction.",
          );
          return;
        }
        if (bytes === 0) {
          failed(own, instructionProblems.noAudio);
          return;
        }
        const clip = {
          audio: new Blob(chunks, { type: recorder.mimeType }),
          recordedMilliseconds: own.stoppedAt - startedAt,
        };
        setWaiting(clip);
        void transcribe(own, clip);
      };
      const startedAt = performance.now();
      recorder.start(250);
      setWaiting(undefined);
      setPhase("recording");
    } catch (error) {
      failed(
        own,
        readingConfiguration
          ? instructionProblems.configuration
          : microphoneProblem(error),
      );
    }
  }
  const stop = () => {
    const own = operation.current;
    if (own?.recorder?.state !== "recording") {
      return;
    }
    setPhase("transcribing");
    own.stoppedAt = performance.now();
    own.recorder.stop();
    release(own);
  };
  return {
    phase,
    status: recordingStatus[phase],
    busy: phase !== "ready",
    problem,
    setupRequired,
    record,
    // Offered only while a clip waits and nothing is running.
    retry:
      waiting && phase === "ready"
        ? () => {
            const own = begin("transcribing");
            if (own) void transcribe(own, waiting);
          }
        : undefined,
    stop,
    cancel: () => {
      cancel();
      setPhase("ready");
      setWaiting(undefined);
      setProblem(undefined);
      setSetupRequired(false);
    },
  };
}
