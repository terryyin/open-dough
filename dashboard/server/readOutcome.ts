// What one performed read of the local authenticated read boundary
// (`./authenticatedRead.ts`) comes to: an answer, a refusal, or a reported
// failure. Shared by `./performedRead.ts`, `./performedBranchRead.ts`,
// `./listedRecordsRead.ts`, `./doneCatalogRead.ts`, and `./containmentRead.ts`.

import type { ProfileAddition } from "./localProfileAddition.ts";
import type {
  ProjectCiHistoryEntryEvidence,
  ProjectCiHistoryGlance,
} from "../src/projectCiHistory.ts";
import type { LandedCiHistory } from "../src/landedCiHistory.ts";
import type {
  CiScopeHistory,
  ScopeHistoryGlance,
} from "../src/ciScopeHistory.ts";
import type { DoneWallTimeGlance } from "../src/ciDoneWallTimeHistory.ts";
import type { StoryCiComparisonAnswer } from "../src/storyCiComparison.ts";
import type { SelectedCiComparisonAnswer } from "../src/selectedCiComparison.ts";
import type { IntentCiProofAnswer } from "./intentCiProofRead.ts";
import type {
  IntentCiStatusAnswer,
  IntentCiStatusNone,
} from "./intentCiStatusRead.ts";
import type { IntentCandidatesAnswer } from "./intentCandidatesRead.ts";
import type { IntentLocationsAnswer } from "./intentLocationsRead.ts";
import type {
  ProjectFileAnswer,
  ProjectTreeAnswer,
} from "./projectBrowseRead.ts";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import type { ReportedFailure } from "./readFailureMessage.ts";
import type { SessionHistoryAnswer } from "../src/sessionHistoryReadSource.ts";
import type { ConfirmedBranch } from "./boardConfirmation.ts";

// What a successful read answers, as the browser reader
// (`../src/authenticatedRead.ts`, `../src/authenticatedBranchRead.ts`) checks it.
export type PinnedFile = { readonly path: string; readonly text: string };
type Answer =
  // The backlog at a revision; with when its ref was asked and when origin
  // last confirmed it, when this read resolved it, and `unrecorded` when a
  // newer confirmation could not be recorded, so the former one answers.
  | {
      readonly revision: string;
      readonly backlog: string;
      readonly askedAt?: string;
      readonly unrecorded?: true;
    }
  | ({ readonly revision: string } & PinnedFile)
  // A revision check, with the head each watched story branch names now, or
  // null when it is no longer published; without branches when the check
  // could not list branch heads.
  | {
      readonly revision: string;
      readonly changed: boolean;
      readonly askedAt?: string;
      readonly branches?: readonly ConfirmedBranch[];
      readonly observedBranches?: readonly ConfirmedBranch[];
    }
  | {
      readonly revision: string;
      readonly path: string;
      readonly committedAt: string;
    }
  // The listed profiles, and the project setting file's text (null when the
  // revision has none).
  | {
      readonly revision: string;
      readonly profiles: readonly PinnedFile[];
      readonly settings: string | null;
    }
  // The done catalog published beside the backlog at a revision, by its
  // text, once it agrees with the record files listed there; or the gap that
  // keeps it from being trusted (`./doneCatalogRead.ts`).
  | { readonly revision: string; readonly catalog: string }
  | { readonly revision: string; readonly gap: string }
  // The texts of the done record files a read named from the revision's
  // agreed done catalog, each at the blob the catalog names for it
  // (`./doneCatalogRead.ts`).
  | {
      readonly revision: string;
      readonly records: readonly PinnedFile[];
    }
  // The commit that added a listed profile's current allocation, or null
  // when its walked history has none.
  | {
      readonly revision: string;
      readonly path: string;
      readonly added: Omit<NonNullable<ProfileAddition>, "avatar"> | null;
    }
  // A recorded branch's head, or null when it is no longer published.
  | {
      readonly revision: string;
      readonly branch: string;
      readonly head: string | null;
    }
  // Whether the revision contains an accepted revision.
  | {
      readonly revision: string;
      readonly accepted: string;
      readonly contained: boolean;
    }
  // The valid session close records published at a revision
  // (`./publishedSessionsRead.ts`).
  | {
      readonly revision: string;
      readonly sessions: readonly PublishedSessionRecord[];
    }
  // Pruned session records (`./publishedSessionHistoryRead.ts`).
  | { readonly sessionHistory: SessionHistoryAnswer }
  | IntentLocationsAnswer
  | IntentCandidatesAnswer
  // Project Intent browsing (`./projectBrowseRead.ts`).
  | ProjectTreeAnswer
  | ProjectFileAnswer
  // Intent's CI status: the judged branch, when it was checked, and the
  // selected check's judgment (`./intentCiStatusRead.ts`); or `none` when
  // the kept form finds nothing for that target.
  | IntentCiStatusAnswer
  | IntentCiStatusNone
  | IntentCiProofAnswer
  | StoryCiComparisonAnswer
  | SelectedCiComparisonAnswer
  // The project's measured landed builds (`./intentCiHistoryRead.ts`), and
  // a selected or scoped read's history, in full or as its glance.
  | LandedCiHistory
  | ProjectCiHistoryGlance
  | ProjectCiHistoryEntryEvidence
  | CiScopeHistory
  | DoneWallTimeGlance
  | ScopeHistoryGlance
  // A path read at a branch head: null when that head does not have it.
  | {
      readonly revision: string;
      readonly path: string;
      readonly text: string | null;
    };

export type Outcome =
  | { readonly kind: "answered"; readonly answer: Answer }
  | {
      readonly kind: "refused";
      readonly status: number;
      readonly message: string;
    }
  | ({ readonly kind: "failed" } & ReportedFailure);

export function answered(answer: Answer): Outcome {
  return { kind: "answered", answer };
}

export const unreachable: Extract<Outcome, { readonly kind: "refused" }> = {
  kind: "refused",
  status: 404,
  message: "That path is not reachable from this source revision.",
};
