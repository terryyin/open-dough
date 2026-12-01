// Disposable state for the proof of one exact attempt and observation round.
// Callers choose their domain key; the real reader validates the wire answer.
import type { readIntentCiProof } from "./authenticatedIntentCiProofRead.ts";
import type { CiProof, CiProofSubject } from "./ciProof.ts";
import { ciWaitOf } from "./intentCiWait.ts";
import type { PublishedSource } from "./publishedSource.ts";

export type ProofRead =
  | CiProof
  | { readonly kind: "unanswered"; readonly detail?: string }
  | { readonly kind: "waiting"; readonly until: Date };

type ProofRequest = {
  readonly source: PublishedSource;
  readonly key: string | undefined;
  readonly subject: CiProofSubject | undefined;
};

export function createCiProofReading(readProof: typeof readIntentCiProof) {
  let selected: ProofRequest | undefined;
  let answer: { readonly key: string; readonly read: ProofRead } | undefined;
  let controller: AbortController | undefined;
  let active = false;
  const listeners = new Set<() => void>();
  const publish = (next: typeof answer) => {
    answer = next;
    for (const listener of listeners) listener();
  };
  const readSelected = () => {
    controller?.abort();
    if (selected?.key === undefined || selected.subject === undefined) return;
    const { source, key, subject } = selected;
    const request = new AbortController();
    controller = request;
    return readProof(source, subject, request.signal)
      .then((read) => {
        if (!request.signal.aborted) publish({ key, read });
      })
      .catch((error: unknown) => {
        if (request.signal.aborted) return;
        const until = ciWaitOf(error);
        const read: ProofRead =
          until === undefined
            ? {
                kind: "unanswered",
                ...(error instanceof Error && error.message !== ""
                  ? { detail: error.message }
                  : {}),
              }
            : { kind: "waiting", until };
        publish({ key, read });
      });
  };
  const waitingUntil = () =>
    active && answer?.key === selected?.key && answer?.read.kind === "waiting"
      ? answer.read.until
      : undefined;
  return {
    getSnapshot: () => answer,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    select(
      source: PublishedSource,
      key: string | undefined,
      subject: CiProofSubject | undefined,
    ) {
      if (active && selected?.source === source && selected.key === key) return;
      if (answer?.read.kind === "waiting") publish(undefined);
      selected = { source, key, subject };
      active = true;
      return readSelected();
    },
    waitingUntil,
    retryHeld() {
      if (waitingUntil() === undefined) return;
      publish(undefined);
      return readSelected();
    },
    dispose() {
      active = false;
      controller?.abort();
    },
  };
}
