// The comparison selected by a published story or session review reader.

import { z } from "zod";
import { objectIdSchema, reviewedFileSchema } from "./storyReviewFiles.ts";
import {
  landedReviewContextSchema,
  reviewRunChoiceSchema,
} from "./storyReviewLandedRun.ts";
import { reviewComparisonSchema } from "./storyReviewPoints.ts";
import type { EstablishedContext } from "./launchRecord.ts";
import { publishedSessionIdSchema } from "./publishedSessionRecord.ts";

// A failed sync from origin: its problem and when the project last synced.
export const reviewSyncFailureSchema = z.object({
  problem: z.string().min(1),
  lastSyncedAt: z.string().min(1).optional(),
});
export type ReviewSyncFailure = z.infer<typeof reviewSyncFailureSchema>;

// Why a review is unavailable when its sync failed and nothing synced earlier
// can answer it.
export const failedSyncExplanation = ({
  problem,
}: Pick<ReviewSyncFailure, "problem">) =>
  `The review could not sync from origin, and nothing synced earlier holds this comparison: ${problem}`;

// Why sessions chosen together cannot be combined, from what keeps one of
// them out.
const uncombinable = (reason: string) =>
  `${reason}, so the chosen sessions cannot be combined.`;

// The chosen session named `name` changes lines that only work outside the
// choice introduced.
export const inseparableExplanation = (name: string) =>
  uncombinable(`${name} needs changes left out of this selection`);

// The chosen session named `name` has no published record to combine.
export const unpublishedAmongExplanation = (name: string) =>
  uncombinable(`${name} published no comparison`);

export const storyReviewEndpoint = "/__agent-launch/review";
// The file diff reads the same comparison as the file list. The query names
// the start and end objects as `baseline` and `tree`, and supplies the file's
// path and, for a rename, its old path.
export const storyReviewFileEndpoint = "/__agent-launch/review/file";
// The same admitted comparison's file text at its *from* and snapshot trees,
// for expanding omitted unified-diff context without a second identity.
export const storyReviewFileTextEndpoint = "/__agent-launch/review/file/text";
// Bound a comparison or file read, including remote fetches.
export const storyReviewWaitMs = 60_000;

// Saved landings retain full branch refs; workspace targets use short names.
export const reviewTargetName = ({
  remote,
  target,
}: Pick<EstablishedContext, "remote" | "target">) =>
  `${remote}/${target.replace(/^refs\/heads\//, "")}`;

export {
  objectIdSchema,
  reviewedFileDiffSchema,
  reviewedFileSchema,
  reviewedFileTextSchema,
  reviewedPathSchema,
  type LineCounts,
  type ReviewedFile,
  type ReviewedFileDiff,
  type ReviewedFileText,
} from "./storyReviewFiles.ts";
export {
  reviewComparisonSchema,
  type ReviewComparison,
} from "./storyReviewPoints.ts";

const fixedComparison = {
  baseline: objectIdSchema,
  tree: objectIdSchema,
  files: z.array(reviewedFileSchema),
};

// Another session was open in the same checkout meanwhile, so the comparison
// may include that session's work.
const sharedCheckout = { shared: z.literal(true).optional() };

export const storyReviewSchema = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("initial-sync-required") }),
    z.object({
      kind: z.literal("published"),
      completion: objectIdSchema,
      // The represented trunk landing; completion retains its own identity.
      landingRevision: objectIdSchema.optional(),
      completedAt: z.iso.datetime(),
      agent: z.string().min(1),
      remote: z.string().min(1),
      target: z.string().min(1),
      ...fixedComparison,
      // A branch story can also compare from its recorded story start to this tree.
      withMerged: reviewComparisonSchema.optional(),
      syncFailure: reviewSyncFailureSchema.optional(),
    }),
    z.object({
      kind: z.literal("published-taken"),
      mode: z.enum(["story-branch", "trunk"]),
      head: objectIdSchema,
      agent: z.string().min(1),
      remote: z.string().min(1),
      target: z.string().min(1),
      ...fixedComparison,
      withMerged: reviewComparisonSchema.optional(),
      // The sync from origin failed; the comparison is the last synced one.
      syncFailure: reviewSyncFailureSchema.optional(),
    }),
    z.object({
      kind: z.literal("landed"),
      landing: landedReviewContextSchema,
      ...fixedComparison,
      syncFailure: reviewSyncFailureSchema.optional(),
    }),
    // A story session's published close record: the selected recorded
    // pair and the session's close time. A record of several ordered ranges
    // names how many and which position is shown; launch history is not
    // required (`../server/publishedSessionReview.ts`).
    z.object({
      kind: z.literal("published-session"),
      session: z.object({
        closedAt: z.iso.datetime(),
        story: z.string().min(1).optional(),
        // Set when the selected range is marked shared-checkout.
        ...sharedCheckout,
      }),
      ranges: z.number().int().min(2).optional(),
      selectedRun: z.string().regex(/^\d+$/).optional(),
      ...fixedComparison,
    }),
    z.object({
      kind: z.literal("landing-unavailable"),
      comparison: z.literal("published-session").optional(),
      reference: z.uuid().optional(),
      explanation: z.string().min(1),
      // Sessions chosen together that cannot be combined: the one whose
      // changes need work left out of the choice, and every chosen session,
      // oldest first, each offered on its own.
      inseparable: z
        .object({
          session: publishedSessionIdSchema,
          sessions: z.array(publishedSessionIdSchema).min(2),
        })
        .optional(),
    }),
    z.object({
      kind: z.literal("unavailable"),
      explanation: z.string().min(1),
    }),
  ])
  .and(
    z.object({
      runs: z.array(reviewRunChoiceSchema).optional(),
      selectedRun: z.string().min(1).optional(),
    }),
  );
export type StoryReview = z.infer<typeof storyReviewSchema>;
