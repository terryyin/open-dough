// The read rules the browser and the local server side share for the local
// authenticated read boundary (`../server/authenticatedRead.ts`): its
// paths, what names a commit or a usable branch, how long one read may wait,
// and how a failure words what was being read. Kept in its own module, with
// no Node import, so the browser bundle can reference the exact same rules
// without pulling in server-only code: `../server/authenticatedRead.ts`
// itself imports Node's `child_process` at runtime (through
// `../server/ghRead.ts`), so nothing under `./` may import that module
// directly.
import { isAdapterProofAttempt, type CiProofSubject } from "./ciProof.ts";
import { measureHistoryTitleWords } from "./ciHistoryMeasureCapability.ts";
import type { PublishedSource } from "./publishedSource.ts";

export const authenticatedReadEndpoint = "/__authenticated-read";

// A read that always asks GitHub can be withheld before reaching the boundary.
export type AuthenticatedReadOptions = {
  readonly asksGitHub?: true;
};

// The search parameter a revision stream uses for the revision the page
// already shows. Distinct from `since` so request accounting and
// `isCheck` keep counting only today's revision checks.
export const revisionStreamAtParameter = "at";

// The search parameter, set to `1`, by which a revision stream also asks for
// story review states.
export const revisionStreamReviewsParameter = "reviews";
export const revisionStreamCiFollowUpsParameter = "ciFollowUps";

// Beside it, the boundary serves the GitHub avatar of the human credited for
// one listed agent profile at a pinned revision.
export const authenticatedAvatarEndpoint = "/__authenticated-avatar";

// Same-origin loopback inspection of this process's newest failed upstream
// reads for one configured source (`../server/readDiagnostics.ts`). Asks
// GitHub nothing.
export const authenticatedReadDiagnosticsEndpoint =
  "/__authenticated-read-diagnostics";

// The published-session listing (`../server/publishedSessionsRead.ts`) is
// asked as `sessions=published` with a pinned revision.
export const publishedSessionsRead = {
  parameter: "sessions",
  value: "published",
} as const;

// The session history (`../server/publishedSessionHistoryRead.ts`) is asked
// as `sessions=history`; a later page names its pin and continuation.
export const sessionHistoryValue = "history";

export const readingSessionHistoryOf = ({
  repository,
}: Pick<PublishedSource, "repository">) =>
  `the session history of ${repository}`;

// The longest wait, in whole seconds, the boundary ever passes on from a
// GitHub rate limit's direction: the installed GitHub request source's own
// rule (`github-request-rules.mjs`), which every Open Dough consumer shares.
// The browser reader refuses anything longer as malformed.
export { longestDirectedWaitSeconds } from "../../Distribution/src/skills/dough-execute-plan/scripts/github-request-rules.mjs";

// A full commit id as GitHub names one; anything else is not a revision.
export const commitShaPattern = /^[0-9a-f]{40}$/;

// A branch name as Git allows it for a published head, narrowed to plain
// segments of letters, digits, `.`, `_`, and `-`, so it can never reshape the
// GitHub endpoint it is put into. The boundary refuses any other name, never
// escaping it; the page never asks it to read or watch one.
const branchSegment = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

export function isSafeBranchName(branch: string): boolean {
  return (
    branch.length <= 255 &&
    !branch.includes("..") &&
    !branch.endsWith(".lock") &&
    branch.split("/").every((segment) => branchSegment.test(segment))
  );
}

// At most this many done records are named by one catalogued record read
// (`../server/doneCatalogRead.ts`): far more than one batch of Recently done,
// or a journey's way to an entry. The page splits a larger ask into reads of
// at most this many (`./doneDetails.ts`).
export const doneRecordsPerRead = 100;

// How long one read may wait for GitHub: the browser's whole read
// (`./publishedWorkRead.ts`), each boundary request's wait for its `gh`
// answers, and each shared `gh` call (`../server/ghRead.ts`) are all given up
// after this.
export const readWaitLimitMs = 30_000;

// What was being read, as a read failure names it: the source's ref while
// it is still to be resolved, a recorded story branch while its head is
// resolved, one repository path at a resolved revision, or when that path was
// last committed as of a resolved revision, which commit added an agent
// profile's current allocation as of a resolved revision, or whether a
// resolved revision contains an accepted one.
export function readingRefOf(
  source: Pick<PublishedSource, "ref" | "repository">,
): string {
  return `${source.ref} of ${source.repository}`;
}

export function readingBranchHeadOf(
  branch: string,
  repository: string,
): string {
  return `branch ${branch} of ${repository}`;
}

// A branch's selected-check judgment (`../server/intentCiStatusRead.ts`).
export function readingCiStatusOf(branch: string, repository: string): string {
  return `the CI status of ${readingBranchHeadOf(branch, repository)}`;
}

// One GitHub Actions run attempt's or ciAdapter attempt's CI proof
// (`../server/intentCiProofRead.ts`).
export function readingCiProofOf(
  subject: CiProofSubject,
  repository: string,
): string {
  return isAdapterProofAttempt(subject)
    ? `the CI proof of attempt ${subject.attemptId} of run ${subject.runId} of ${repository}`
    : `the CI proof of run ${String(subject.runId)} attempt ${String(subject.runAttempt)} of ${repository}`;
}

// A project's collected CI wall time history (`../server/intentCiHistoryRead.ts`),
// as Done and other wall-time readers ask for it.
export function readingCiHistoryOf(repository: string): string {
  return `the CI wall time history of ${repository}`;
}

// Project Intent's CI status history by CI time without runner waits.
export function readingCiMeasureHistoryOf(repository: string): string {
  return `the ${measureHistoryTitleWords} of ${repository}`;
}

export function readingCiScopeHistoryOf(
  repository: string,
  path: string,
  revision: string,
): string {
  return `the collected test execution time history of ${path} through ${revision} of ${repository}`;
}

// A selected story's CI comparison (`../server/intentCiComparisonRead.ts`).
export function readingCiComparisonOf(
  identity: string,
  repository: string,
): string {
  return `the CI comparison of ${identity} of ${repository}`;
}

export function readingPathAt(path: string, revision: string): string {
  return `${path} at ${revision}`;
}

// Every path a published revision tracks (`../server/projectBrowseRead.ts`).
export function readingTrackedFilesAt(
  repository: string,
  revision: string,
): string {
  return `the tracked files of ${repository} at ${revision}`;
}

export function readingLastCommitAt(path: string, revision: string): string {
  return `the last commit of ${path} at ${revision}`;
}

export function readingAdditionAt(path: string, revision: string): string {
  return `the commit that added ${path} at ${revision}`;
}

export function readingContainmentAt(
  accepted: string,
  revision: string,
): string {
  return `whether ${revision} contains ${accepted}`;
}

// What a read GitHub's rate limit kept from being asked at all is told: by the
// page while its limit stands, by the boundary while the process holds reads
// back, and by a project addition's repository check.
export function notAskedOfGitHub(what: string): string {
  return `GitHub limited the rate of the local GitHub CLI's requests, so ${what} was not asked of GitHub.`;
}
