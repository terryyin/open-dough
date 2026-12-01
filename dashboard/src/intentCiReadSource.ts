import {
  readIntentCiComparison,
  readSelectedIntentCiComparison,
} from "./authenticatedIntentCiComparisonRead.ts";
import {
  readIntentCiDoneWallTimeHistory,
  readIntentCiHistory,
  readIntentCiHistoryEntryEvidence,
  readIntentCiHistoryEvidence,
  readIntentCiScopeHistory,
} from "./authenticatedIntentCiHistoryRead.ts";
import { readIntentCiProof } from "./authenticatedIntentCiProofRead.ts";
import {
  readIntentCiStatus,
  readKeptIntentCiStatus,
} from "./authenticatedIntentCiStatusRead.ts";

// Uncached CI reads. The disposable reading owners keep abort, identity,
// attempt and refresh-round checks; the authenticated readers validate.
export type IntentCiReadSource = {
  readonly readComparison: typeof readIntentCiComparison;
  readonly readSelectedComparison?: typeof readSelectedIntentCiComparison;
  readonly readProof: typeof readIntentCiProof;
  readonly readStatus: typeof readIntentCiStatus;
  readonly readKeptStatus: typeof readKeptIntentCiStatus;
  readonly readHistory: typeof readIntentCiHistory;
  readonly readHistoryEntryEvidence: typeof readIntentCiHistoryEntryEvidence;
  readonly readHistoryEvidence: typeof readIntentCiHistoryEvidence;
  readonly readDoneWallTimeHistory: typeof readIntentCiDoneWallTimeHistory;
  readonly readScopeHistory: typeof readIntentCiScopeHistory;
};

export const authenticatedIntentCiReads: IntentCiReadSource = {
  readComparison: readIntentCiComparison,
  readSelectedComparison: readSelectedIntentCiComparison,
  readProof: readIntentCiProof,
  readStatus: readIntentCiStatus,
  readKeptStatus: readKeptIntentCiStatus,
  readHistory: readIntentCiHistory,
  readHistoryEntryEvidence: readIntentCiHistoryEntryEvidence,
  readHistoryEvidence: readIntentCiHistoryEvidence,
  readDoneWallTimeHistory: readIntentCiDoneWallTimeHistory,
  readScopeHistory: readIntentCiScopeHistory,
};
