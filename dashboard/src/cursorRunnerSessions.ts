// The Running Cursor sessions read. The launch record stays the session
// identity. The label is that client's current screen. A runner that is
// not running, or cannot be reached, answers no sessions.
import { z } from "zod";
import { cursorHeldLabelSchema } from "./cursorHeldLabel.ts";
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

export const runningCursorSessionsSchema = z.object({
  runner: cursorRunnerStatusSchema,
  sessions: z.array(
    z.object({
      record: launchRecordSchema,
      label: cursorHeldLabelSchema,
    }),
  ),
});

export type RunningCursorSessions = z.infer<typeof runningCursorSessionsSchema>;
