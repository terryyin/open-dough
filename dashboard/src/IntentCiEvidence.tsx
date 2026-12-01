// The owner of Intent's CI evidence, one for Project Intent and one for the
// selected story (`./IntentPerspective.tsx`): which branch is judged
// (`./intentCiTarget.ts`), its judgment as
// `./authenticatedIntentCiStatusRead.ts` answers it, and the CI proof of the
// attempt that judgment shows (`./shownCiProofRun.ts`,
// `./authenticatedIntentCiProofRead.ts`); or a selected done / Taken Trunk Mode
// story's CI comparison (`./useIntentCiComparison.ts`) with each endpoint's
// proof summary (`./useIntentCiComparisonEntries.ts`); or a Taken Story Branch
// story's live judgment plus provisional comparison. Beside the trunk's
// judgment it reads the project's collected CI time without runner waits
// history (`./useIntentCiHistory.ts`) with each read of that judgment. Intent's CI
// status homepage (`./IntentCiStatus.tsx`), a selected entry's or folder's Summary
// (`./IntentScopeProof.tsx`), and a selected file's Proof
// (`./IntentFileProof.tsx`) all read it, so selecting, drilling and returning
// home ask CI nothing again. The judgment (`./useIntentCiJudgment.ts`) is read
// again when the judged branch changes, when the page's revision check finds
// the judged branch at a new head (the head `./intentCiTarget.ts` gives), and
// on Check again, and its proof (`./useIntentCiShownProof.ts`) with each
// judgment; nothing is read while it is not active. A done-story comparison is
// read on each selection and on its Check again, which also reads its endpoint
// proofs again, and is remembered once final; a Taken comparison re-reads when
// the observed tip moves. A Done comparison also carries the published
// result endpoint that its historical source owner established, separately
// from the comparison's measured CI revision.

import type { CiFollowUpReading } from "./ciFollowUpReading.ts";
import { createContext, useContext, type ReactNode } from "react";
import type { ScopeHistoryEndpoint } from "./ciScopeHistory.ts";
import { ciTargetOf } from "./intentCiTarget.ts";
import { intentCiHistorySourceKey } from "./intentCiHistorySourceKey.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import type { CiComparisonRange } from "./selectedCiComparison.ts";
import { useKeptReading } from "./pageIntentReading.tsx";
import { useIntentCiComparison } from "./useIntentCiComparison.ts";
import {
  useIntentCiComparisonEndpointProofs,
  useSelectedComparisonEvidence,
} from "./useIntentCiComparisonEntries.ts";
import { useIntentCiJudgment } from "./useIntentCiJudgment.ts";
import { useIntentCiHistory } from "./useIntentCiHistory.ts";
import { useIntentCiShownProof } from "./useIntentCiShownProof.ts";

export type { CiEvidence } from "./intentCiEvidenceModel.ts";
import type {
  ChosenSessionRange,
  CiEvidence,
} from "./intentCiEvidenceModel.ts";

// Snapshot retrieval can happen on time alone. Only a different published head
// changes this endpoint and the observation time attached to its local history.
function useObservedTrunkEndpoint(
  source: PublishedSource,
  work: PublishedWork | undefined,
) {
  const key = `${intentCiHistorySourceKey(source)}#${work?.revision ?? ""}`;
  const endpoint =
    work === undefined
      ? undefined
      : {
          revision: work.revision,
          at: work.retrievedAt.toISOString(),
        };
  const [observed, setObserved] = useKeptReading(
    "ciObservedTrunkEndpoint",
    () => ({ key, endpoint }),
  );
  if (observed.key !== key) {
    setObserved({ key, endpoint });
    return endpoint;
  }
  return observed.endpoint;
}

const CiEvidenceContext = createContext<CiEvidence>({ kind: "inactive" });

export const useIntentCiEvidence = (): CiEvidence =>
  useContext(CiEvidenceContext);

// The judged branch's reading and its shown proof, or a done / Taken story's
// comparison and each endpoint's proof summary, read only while ACTIVE. One
// element type whatever the target, so a changed target never remounts what
// it wraps.
export function IntentCiEvidenceProvider({
  source,
  work,
  selectedIdentity,
  active,
  doneEndpoint,
  doneEndpointReason,
  selectedRange,
  selectedRangeGap,
  combinedRanges,
  children,
}: {
  readonly source: PublishedSource;
  readonly work: PublishedWork | undefined;
  // The page's selected story, if any.
  readonly selectedIdentity: string | undefined;
  // Whether anything Intent shows reads CI now.
  readonly active: boolean;
  readonly doneEndpoint?: ScopeHistoryEndpoint;
  readonly doneEndpointReason?: string;
  readonly selectedRange?: CiComparisonRange;
  // Why a selection has no range to measure; nothing is measured instead.
  readonly selectedRangeGap?: string;
  // Sessions chosen together: each chosen range, measured once chosen.
  readonly combinedRanges?: readonly ChosenSessionRange[];
  readonly children: ReactNode;
}) {
  const target = ciTargetOf(source, work, selectedIdentity);
  const projectEndpoint = useObservedTrunkEndpoint(
    source,
    target.kind === "judged" && target.story === undefined ? work : undefined,
  );
  const judgedBranch =
    active && target.kind === "judged" ? target.branch : undefined;
  const comparisonIdentity =
    active && target.kind === "comparison"
      ? target.identity
      : active && target.kind === "judged"
        ? target.comparisonIdentity
        : undefined;
  const comparisonHead =
    target.kind === "comparison"
      ? target.head
      : target.kind === "judged"
        ? target.head
        : undefined;
  const judged = useIntentCiJudgment(
    source,
    judgedBranch,
    target.kind === "judged" ? target.head : undefined,
  );
  const proof = useIntentCiShownProof(
    source,
    judged.shown,
    judged.proofReadRound,
  );
  const history = useIntentCiHistory(
    source,
    target.kind === "judged" && target.story === undefined
      ? judged.round
      : undefined,
  );
  const comparison = useIntentCiComparison(
    source,
    comparisonIdentity,
    comparisonIdentity === undefined ? undefined : comparisonHead,
  );
  const endpointProofs = useIntentCiComparisonEndpointProofs(
    source,
    comparison.shown,
    comparison.checkedAgain,
  );
  const selectedComparison = useSelectedComparisonEvidence(
    source,
    comparisonIdentity,
    selectedRange,
    selectedRangeGap,
    combinedRanges,
  );
  const selectedEvidence =
    selectedComparison === undefined ? {} : { selectedComparison };
  let evidence: CiEvidence = { kind: "inactive" };
  if (active && target.kind === "gap") evidence = target;
  else if (active && target.kind === "comparison")
    evidence = {
      kind: "comparison",
      phase: target.phase,
      source,
      story: target.story,
      identity: target.identity,
      comparison,
      endpointProofs,
      ...selectedEvidence,
      ...(target.phase === "done" && doneEndpoint !== undefined
        ? { doneEndpoint }
        : {}),
      ...(target.phase === "done" && doneEndpointReason !== undefined
        ? { doneEndpointReason }
        : {}),
    };
  else if (judgedBranch !== undefined && target.kind === "judged")
    evidence = {
      kind: "judged",
      source,
      branch: judgedBranch,
      story: target.story,
      judged,
      proof,
      ...(history === undefined ? {} : { history }),
      ...(projectEndpoint === undefined ? {} : { projectEndpoint }),
      ...(target.comparisonIdentity === undefined
        ? {}
        : {
            comparison,
            comparisonStory: target.story ?? target.comparisonIdentity,
            ...(endpointProofs === undefined ? {} : { endpointProofs }),
            ...selectedEvidence,
          }),
    };
  return (
    <CiEvidenceContext.Provider value={evidence}>
      {children}
    </CiEvidenceContext.Provider>
  );
}

// A static local evidence source for the retained route, without live hooks.
export function IntentCiRetainedProvider({
  source,
  identity,
  revision,
  reading,
  problem,
  retry,
  children,
}: {
  readonly source: PublishedSource;
  readonly identity: string;
  readonly revision: string;
  readonly reading: CiFollowUpReading | undefined;
  readonly problem: string | undefined;
  readonly retry: () => void;
  readonly children: ReactNode;
}) {
  return (
    <CiEvidenceContext
      value={{
        kind: "retained",
        source,
        identity,
        ...(reading === undefined
          ? {
              doneEndpointReason:
                problem ?? "Reading the selected story’s published landing…",
            }
          : { doneEndpoint: { revision, at: reading.at } }),
        reading,
        problem,
        retry,
      }}
    >
      {children}
    </CiEvidenceContext>
  );
}
