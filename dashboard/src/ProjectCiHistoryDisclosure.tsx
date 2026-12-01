import { useEffect, useState } from "react";
import { CiHistoryEntryEvidence } from "./CiHistoryEntryEvidence.tsx";
import { PriorBuildReferenceEvidence } from "./IntentCiPriorBuildReference.tsx";
import { landedCiEntryKey } from "./landedCiHistory.ts";
import { useIntentCiReads } from "./pageReads.tsx";
import type { ProjectCiHistoryEvidence } from "./projectCiHistory.ts";
import type { PublishedSource } from "./publishedSource.ts";

type EvidenceRequest = {
  readonly source: PublishedSource;
  readonly observation: string;
};
type EvidenceSettlement = {
  readonly request: EvidenceRequest;
} & (
  | { readonly kind: "ready"; readonly evidence: ProjectCiHistoryEvidence }
  | { readonly kind: "failed"; readonly message: string }
);

export function ProjectCiHistoryDisclosure({
  source,
  observation,
}: {
  readonly source: PublishedSource;
  readonly observation: string;
}) {
  const { readHistoryEvidence } = useIntentCiReads();
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState<EvidenceRequest>();
  const [settled, setSettled] = useState<EvidenceSettlement>();
  const current = request?.observation === observation ? request : undefined;
  const shown =
    current !== undefined && settled?.request === current ? settled : undefined;
  if (open && current === undefined) setRequest({ source, observation });

  useEffect(() => {
    if (current === undefined) return;
    const controller = new AbortController();
    void readHistoryEvidence(
      current.source,
      current.observation,
      controller.signal,
    ).then(
      (evidence) => {
        if (controller.signal.aborted) return;
        if (evidence.observation === current.observation)
          setSettled({ request: current, kind: "ready", evidence });
        else
          setSettled({
            request: current,
            kind: "failed",
            message:
              "The CI history evidence did not match the displayed history.",
          });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setSettled({
          request: current,
          kind: "failed",
          message:
            error instanceof Error && error.message !== ""
              ? error.message
              : "The CI history evidence could not be read.",
        });
      },
    );
    return () => {
      controller.abort();
    };
  }, [current, readHistoryEvidence]);

  return (
    <details
      className="intent-ci-history-evidence"
      onToggle={(event) => {
        const opened = event.currentTarget.open;
        setOpen(opened);
        if (opened && shown?.kind === "failed")
          setRequest({ source, observation });
      }}
    >
      <summary>Builds and evidence</summary>
      {open && shown === undefined && (
        <p role="status" className="intent-ci-history-note">
          Reading CI history evidence…
        </p>
      )}
      {open && shown?.kind === "failed" && (
        <>
          <p role="alert">{shown.message}</p>
          <button
            type="button"
            className="start-launch-button"
            onClick={() => {
              setRequest({ source, observation });
            }}
          >
            Retry evidence
          </button>
        </>
      )}
      {open && shown?.kind === "ready" && (
        <>
          <ul aria-label="Builds and evidence">
            {shown.evidence.entries.map((entry) => (
              <CiHistoryEntryEvidence
                key={landedCiEntryKey(entry)}
                entry={entry}
              />
            ))}
          </ul>
          {shown.evidence.reference !== undefined && (
            <PriorBuildReferenceEvidence
              reference={shown.evidence.reference}
              entries={shown.evidence.entries}
            />
          )}
        </>
      )}
    </details>
  );
}
