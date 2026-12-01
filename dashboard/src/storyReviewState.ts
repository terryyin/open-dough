// A done story's review state, kept per project and story identity on the
// machine serving the dashboard (`../server/storyReviewStates.ts`): the
// developer's judgment, saved at `reviewedAt`, that they reviewed the story's
// sessions completed by then. Beside it, explicit marks of single sessions by
// their identity (`./recentlyDoneListing.ts`), each winning over
// `reviewedAt`. A story with no saved state is unreviewed.
// Local evidence only, never a published story fact.
import { z } from "zod";
import { workIdentitySchema } from "./launchRequest.ts";

// GET `?id=<project>` answers the project's saved story review states by
// story identity; POST with a change sets or clears one story's or one
// session's state and answers the same.
export const storyReviewStateEndpoint =
  "/__project-configuration/story-review-states";

export const storyReviewMarkSchema = z.object({
  reviewedAt: z.iso.datetime().optional(),
  sessions: z.record(z.string(), z.boolean()).optional(),
});
export type StoryReviewMark = z.infer<typeof storyReviewMarkSchema>;

// A project's saved story review states by story identity.
export const savedStoryReviewStatesSchema = z.object({
  stories: z.record(z.string(), storyReviewMarkSchema),
});
export type SavedStoryReviewStates = z.infer<
  typeof savedStoryReviewStatesSchema
>;

// Every answer names the dashboard server instance serving it and the
// sequence of the last change that instance saved, so a page can order
// answers from one instance.
export const storyReviewStatesAnswerSchema =
  savedStoryReviewStatesSchema.extend({
    serverInstance: z.string().min(1),
    sequence: z.number().int().nonnegative(),
  });
export type StoryReviewStatesAnswer = z.infer<
  typeof storyReviewStatesAnswerSchema
>;

// Names the story by its identity, never a path, and, for one session's
// explicit mark, the session by its identity. A story's change replaces its
// sessions' explicit marks.
export const storyReviewStateChangeSchema = z.strictObject({
  identity: workIdentitySchema,
  session: z.string().min(1).max(200).optional(),
  reviewed: z.boolean(),
});
export type StoryReviewStateChange = z.infer<
  typeof storyReviewStateChangeSchema
>;

// A revision stream asked for review states (`reviews=1`) carries them as
// this named event: every configured project's answer at open, then the
// changed project's answer after each saved change.
export const storyReviewStatesEvent = "review-states";
export const storyReviewStatesEventSchema = z.object({
  projects: z.record(z.string(), storyReviewStatesAnswerSchema),
});
export type StoryReviewStatesEvent = z.infer<
  typeof storyReviewStatesEventSchema
>;

// One `review-states` frame's data, or undefined when it is not one.
export function storyReviewStatesFromFrame(
  data: unknown,
): StoryReviewStatesEvent | undefined {
  if (typeof data !== "string") return undefined;
  try {
    return storyReviewStatesEventSchema.safeParse(JSON.parse(data)).data;
  } catch {
    return undefined;
  }
}
