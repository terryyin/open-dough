// Native conversation identity and continuation remain specific to each host.
import { z } from "zod";

const claudeSessionSchema = z.object({
  host: z.literal("claude"),
  sessionId: z.string().min(1),
  shortId: z.string().min(1),
  name: z.string(),
});

const codexSessionSchema = z.object({
  host: z.literal("codex"),
  location: z.literal("cloud").optional(),
  sessionId: z.string().min(1),
  name: z.string(),
  hostedOutcomeReference: z.uuid().optional(),
  continuation: z
    .object({
      workspace: z.string().min(1),
      endpoint: z.string().min(1),
      args: z.array(z.string()),
      // Context for continuing a conversation after native observation ends.
      notice: z.string().optional(),
    })
    .optional(),
});

// The printed create-chat id, plus the workspace and resume command that
// continue it. No alias and no endpoint.
const cursorSessionSchema = z.object({
  host: z.literal("cursor"),
  sessionId: z.uuid(),
  name: z.string(),
  continuation: z.object({
    workspace: z.string().min(1),
    args: z.array(z.string()),
    // A chosen-model launch's session-scoped Cursor configuration
    // (server/hosts/cursor/sessionScope.ts). Absent on Default launches
    // and on records kept before scopes existed.
    configScope: z.string().min(1).optional(),
  }),
});

export const hostSessionSchema = z.discriminatedUnion("host", [
  claudeSessionSchema,
  codexSessionSchema,
  cursorSessionSchema,
]);

export type ClaudeSession = z.infer<typeof claudeSessionSchema>;
export type CodexSession = z.infer<typeof codexSessionSchema>;
export type CursorSession = z.infer<typeof cursorSessionSchema>;
export type HostSession = z.infer<typeof hostSessionSchema>;

export function isCloudSession(
  session: HostSession,
): session is CodexSession & { location: "cloud" } {
  return session.host === "codex" && session.location === "cloud";
}

export function hostedOutcomeReferenceOf(
  session: HostSession,
): string | undefined {
  return isCloudSession(session) ? session.hostedOutcomeReference : undefined;
}
