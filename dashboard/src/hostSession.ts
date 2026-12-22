// Native conversation identity and continuation remain specific to each host.
import { z } from "zod";

const claudeSessionSchema = z.object({
  host: z.literal("claude"),
  // A hosted session has its own shape below.
  location: z.undefined().optional(),
  sessionId: z.string().min(1),
  shortId: z.string().min(1),
  name: z.string(),
});

// A session hosted on claude.ai. Nothing on this machine lists or controls it;
// its address is the only way back to it.
const claudeSessionId = /^session_[A-Za-z0-9]+$/;
const claudeSessionPage = "https://claude.ai/code";
const claudeCloudSessionSchema = z
  .object({
    host: z.literal("claude"),
    location: z.literal("cloud"),
    sessionId: z.string().regex(claudeSessionId),
    name: z.string(),
    url: z.url(),
  })
  .refine(({ sessionId, url }) => url === `${claudeSessionPage}/${sessionId}`);

// The hosted session a printed address opens, its query dropped, or nothing
// when it is not exactly a claude.ai session's address.
export function claudeCloudAddress(
  printed: string,
): Pick<ClaudeCloudSession, "sessionId" | "url"> | undefined {
  const [url = ""] = printed.split("?", 1);
  const sessionId = url.slice(claudeSessionPage.length + 1);
  return claudeSessionId.test(sessionId) &&
    url === `${claudeSessionPage}/${sessionId}`
    ? { sessionId, url }
    : undefined;
}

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

// A cursor session hosted in the cloud. Nothing on this machine continues it;
// its address is the only way back to it. Tried before the local cursor
// session, which shares host "cursor".
const cursorCloudAgentId =
  /^bc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cursorAgentPage = "https://cursor.com/agents";
const cursorCloudSessionSchema = z
  .object({
    host: z.literal("cursor"),
    location: z.literal("cloud"),
    sessionId: z.string().regex(cursorCloudAgentId),
    name: z.string(),
    url: z.url(),
    // The provider branch from the confirmed agent document, once it has one.
    branch: z.string().min(1).optional(),
  })
  .refine(({ sessionId, url }) => url === `${cursorAgentPage}/${sessionId}`);

// The printed create-chat id, plus the workspace and resume command that
// continue it. No alias and no endpoint.
const cursorSessionSchema = z.object({
  host: z.literal("cursor"),
  // A hosted session has its own shape above.
  location: z.undefined().optional(),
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

export const hostSessionSchema = z.union([
  claudeCloudSessionSchema,
  cursorCloudSessionSchema,
  z.discriminatedUnion("host", [
    claudeSessionSchema,
    codexSessionSchema,
    cursorSessionSchema,
  ]),
]);

export type ClaudeSession = z.infer<typeof claudeSessionSchema>;
export type ClaudeCloudSession = z.infer<typeof claudeCloudSessionSchema>;
export type CodexSession = z.infer<typeof codexSessionSchema>;
export type CursorCloudSession = z.infer<typeof cursorCloudSessionSchema>;
export type CursorSession = z.infer<typeof cursorSessionSchema>;
export type HostSession = z.infer<typeof hostSessionSchema>;

export function isCodexCloudSession(
  session: HostSession,
): session is CodexSession & { location: "cloud" } {
  return session.host === "codex" && session.location === "cloud";
}

export function isCloudSession(
  session: HostSession,
): session is HostSession & { readonly location: "cloud" } {
  return session.location === "cloud";
}

// A session hosted on claude.ai: no client here lists or controls it, so its
// Mark as done is a dashboard-local mark only.
export function isClaudeCloudSession(
  session: HostSession,
): session is ClaudeCloudSession {
  return session.host === "claude" && isCloudSession(session);
}

// A local Cursor session the runner resumes. A hosted agent has no
// continuation on this machine.
export function isCursorRunnerSession(
  session: HostSession,
): session is CursorSession {
  return session.host === "cursor" && !isCloudSession(session);
}

// A Grok Build agent hosted in the cloud. Nothing here resumes or stops it.
export function isCursorCloudSession(
  session: HostSession,
): session is CursorCloudSession {
  return session.host === "cursor" && isCloudSession(session);
}

// Whether its host's client can show this session in a terminal on this
// machine, where the host has one. A hosted Claude session opens only on
// claude.ai. A hosted Grok session opens only at its saved agent address.
// A Codex cloud thread still opens in a terminal here.
export function opensInTerminal(session: HostSession): boolean {
  return !isClaudeCloudSession(session) && !isCursorCloudSession(session);
}

export function hostedOutcomeReferenceOf(
  session: HostSession,
): string | undefined {
  return isCodexCloudSession(session)
    ? session.hostedOutcomeReference
    : undefined;
}
