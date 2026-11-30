// Review changes opens a story's review in Intent, with one entry for review
// journeys in every browser test group. The Intent review
// (./intentReviewChangesPage.ts) owns where each of the review's controls
// lives, so a change to the review's layout edits those objects, not the
// journeys. Opening a story selects it, then presses the toolbar's Review
// changes (./intentReviewChangesOpening.ts). `openPublishedSessionReviewChanges`
// opens Intent at a session entry's session; `returnToBoard` leaves review
// for the Board.

export type { Using } from "./reviewChangesComparison.ts";
export { intentReviewFiles } from "./intentReviewFiles.ts";
export {
  expectIntentReviewFocused,
  expectIntentReviewOpened,
  intentReviewComparison,
  returnToIntentReviewHome,
  type IntentReviewChanges,
} from "./intentReviewChangesPage.ts";
export {
  beginIntentReviewChanges,
  expectReviewChangesOffered,
  openIntentReviewChanges,
  openPublishedSessionReviewChanges,
  pressToolbarReviewChanges,
  publishedSessionReviewControl,
  returnToBoard,
  toolbarReviewChanges,
} from "./intentReviewChangesOpening.ts";
