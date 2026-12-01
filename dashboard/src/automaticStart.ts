// What the dashboard answered a completion naming a next story: the story's
// execution started, was held with a reason and its detail, or waits for a
// manual start because automatic starts are off. Kept on the
// reporting attempt beside its completion (`./launchOutcome.ts`), so a retried
// or later report from the same launch reads it and is not evaluated again;
// one without an outcome began its evaluation and never recorded the answer.
import { z } from "zod";

export const automaticStartOutcomeSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("started"), attempt: z.uuid() }),
  z.strictObject({ state: z.literal("off") }),
  z.strictObject({
    state: z.literal("held"),
    reason: z.string().min(1),
    detail: z.string(),
  }),
]);

export type AutomaticStartOutcome = z.infer<typeof automaticStartOutcomeSchema>;

export const automaticStartSchema = z.strictObject({
  nextStory: z.string().min(1),
  // The next story's title from the backlog answer the evaluation read.
  title: z.string().min(1).optional(),
  evaluatedAt: z.iso.datetime(),
  outcome: automaticStartOutcomeSchema.optional(),
});

export type AutomaticStart = z.infer<typeof automaticStartSchema>;
