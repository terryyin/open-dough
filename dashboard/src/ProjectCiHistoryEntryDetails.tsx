import { useEffect, useState } from "react";
import { CiHistoryEntryEvidence } from "./CiHistoryEntryEvidence.tsx";
import type { MeasuredEntry } from "./landedCiHistory.ts";
import { useIntentCiReads } from "./pageReads.tsx";
import type { PublishedSource } from "./publishedSource.ts";

type EntryResult =
  | { readonly kind: "ready"; readonly entry: MeasuredEntry }
  | { readonly kind: "failed"; readonly message: string };

// One mounted selection owns the read and any retries for that chart entry.
export function ProjectCiHistoryEntryDetails({
  source,
  observation,
  entryKey,
}: {
  readonly source: PublishedSource;
  readonly observation: string;
  readonly entryKey: string;
}) {
  const { readHistoryEntryEvidence } = useIntentCiReads();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<EntryResult>();

  useEffect(() => {
    const controller = new AbortController();
    void readHistoryEntryEvidence(
      source,
      observation,
      entryKey,
      controller.signal,
    ).then(
      (entry) => {
        if (!controller.signal.aborted) setResult({ kind: "ready", entry });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          kind: "failed",
          message:
            error instanceof Error && error.message !== ""
              ? error.message
              : "The CI entry evidence could not be read.",
        });
      },
    );
    return () => {
      controller.abort();
    };
  }, [attempt, entryKey, observation, readHistoryEntryEvidence, source]);

  return (
    <div className="intent-ci-history-evidence">
      {result === undefined && (
        <p role="status" className="intent-ci-history-note">
          Reading selected CI entry evidence…
        </p>
      )}
      {result?.kind === "failed" && (
        <>
          <p role="alert">{result.message}</p>
          <button
            type="button"
            className="start-launch-button"
            onClick={() => {
              setResult(undefined);
              setAttempt(attempt + 1);
            }}
          >
            Retry selected evidence
          </button>
        </>
      )}
      {result?.kind === "ready" && (
        <ul aria-label="Selected CI entry evidence">
          <CiHistoryEntryEvidence entry={result.entry} />
        </ul>
      )}
    </div>
  );
}
