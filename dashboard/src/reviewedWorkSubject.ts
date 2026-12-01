// Review names a story and, for its published session ranges, that session.
import { z } from "zod";
import { workIdentitySchema } from "./launchRequest.ts";

export const reviewedStorySubjectSchema = z.object({
  source: z.string().min(1),
  identity: workIdentitySchema,
});
export type ReviewedStorySubject = z.infer<typeof reviewedStorySubjectSchema>;

// Sessions chosen together with `published` are reviewed as one combined
// comparison (`../server/publishedSessionsCombined.ts`).
export const reviewedPublishedSessionSubjectSchema =
  reviewedStorySubjectSchema.extend({
    published: z.uuid(),
    together: z.array(z.uuid()).min(1).optional(),
  });
export type ReviewedPublishedSessionSubject = z.infer<
  typeof reviewedPublishedSessionSubjectSchema
>;

export type ReviewedWorkSubject =
  ReviewedStorySubject | ReviewedPublishedSessionSubject;

export const isReviewedPublishedSessionSubject = (
  subject: ReviewedWorkSubject,
): subject is ReviewedPublishedSessionSubject => "published" in subject;

export function reviewedWorkQuery(subject: ReviewedWorkSubject) {
  const { source, identity } = subject;
  return {
    source,
    identity,
    ...(isReviewedPublishedSessionSubject(subject)
      ? {
          published: subject.published,
          ...(subject.together === undefined
            ? {}
            : { together: subject.together.join(",") }),
        }
      : {}),
  };
}
