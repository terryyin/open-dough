// A revision-stream `data` frame (`./revisionCheckRead.ts`) that carries
// today's failure or limited shape instead of a sample. Limited answers update
// the page's rate-limit record.
import { z } from "zod";
import { transientReadRecovery } from "./authenticatedGet.ts";
import { longestDirectedWaitSeconds } from "./authenticatedReadRules.ts";
import { ReadProblem } from "./readProblem.ts";
import { noteLimit, standingLimit } from "./readingLimit.ts";

const streamErrorAnswer = z.object({
  error: z.string().min(1),
  retryAfterSeconds: z
    .number()
    .int()
    .min(0)
    .max(longestDirectedWaitSeconds)
    .optional(),
  recovery: transientReadRecovery,
});

// Throws the frame's problem when it answers a failure; returns otherwise.
export function throwStreamFailure(body: unknown, reading: string): void {
  const failed = streamErrorAnswer.safeParse(body);
  if (!failed.success) return;
  const { error, retryAfterSeconds, recovery } = failed.data;
  if (retryAfterSeconds !== undefined) {
    noteLimit(retryAfterSeconds);
  }
  const resumesAt =
    retryAfterSeconds === undefined ? undefined : standingLimit();
  throw new ReadProblem(
    error,
    resumesAt === undefined ? undefined : { reading, resumesAt },
    recovery,
  );
}
