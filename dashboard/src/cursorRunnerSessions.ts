// The Running Cursor sessions read. The launch record stays the session
// identity. The label is that client's current screen. A runner that is
// not running, or cannot be reached, answers no sessions.
import { z } from "zod";
import { cursorHeldLabelSchema } from "./cursorHeldLabel.ts";
import { isCursorRunnerSession } from "./hostSession.ts";
import { agentLaunchEndpoint } from "./launchRequest.ts";
import { launchRecordSchema } from "./launchRecord.ts";
import { hostName } from "./sessionCapabilities.ts";

export const cursorRunnerSessionsEndpoint = `${agentLaunchEndpoint}/cursor-sessions`;

// Minimum gap after a settled Running Cursor sessions list answer before the
// section's next owned ask. Matches the held-session reuse default
// (DOUGH_SESSIONS_REUSE_MS).
export const askGapMs = 1_000;

// Whether this read found a runner that is already accepting, and answered.
export const cursorRunnerStatusSchema = z.enum([
  "running",
  "not-running",
  "unreachable",
]);

export type CursorRunnerStatus = z.infer<typeof cursorRunnerStatusSchema>;

// What a read says about the Cursor runner itself. A held client's screen
// label is that screen's own words.
export function cursorRunnerSentence(
  runner: CursorRunnerStatus | "reading",
): string {
  const name = hostName("cursor");
  switch (runner) {
    case "reading":
      return `Reading the ${name} runner…`;
    case "running":
      return `The ${name} runner is running.`;
    case "not-running":
      return `The ${name} runner is not running.`;
    case "unreachable":
      return `The ${name} runner cannot be reached.`;
  }
}

// A row of the local runner listing. A hosted agent is not one, even when a
// local held label is attached to its record.
const runningCursorSessionSchema = z
  .object({
    record: launchRecordSchema,
    label: cursorHeldLabelSchema,
  })
  .refine((row) => isCursorRunnerSession(row.record.session), {
    message: "A hosted session is not a Running Cursor sessions row.",
  });

export const runningCursorSessionsSchema = z.object({
  runner: cursorRunnerStatusSchema,
  sessions: z.array(runningCursorSessionSchema),
});

export type RunningCursorSessions = z.infer<typeof runningCursorSessionsSchema>;
