// @ts-check
// A host session as a kept launch records it, or as `makeMe.aHostSession`.

/** @typedef {import("../../../dashboard/src/hostSession.ts").ClaudeSession} ClaudeSession */
/** @typedef {import("../../../dashboard/src/hostSession.ts").ClaudeCloudSession} ClaudeCloudSession */
/** @typedef {import("../../../dashboard/src/hostSession.ts").CodexSession} CodexSession */
/** @typedef {import("../../../dashboard/src/hostSession.ts").CursorSession} CursorSession */
/** @typedef {import("../../../dashboard/src/hostSession.ts").CursorCloudSession} CursorCloudSession */
/**
 * A Codex session with its saved continuation; only a predecessor record
 * lacks one.
 * @typedef {CodexSession & { continuation: NonNullable<CodexSession["continuation"]> }} SavedCodexSession
 */

/**
 * A `claude` session by its ID and short ID (its native alias), which is
 * otherwise the ID's first eight characters. The name defaults to the
 * launch record's title when its native name is not stated.
 * @typedef {{ sessionId: string, shortId?: string, name?: string }} ClaudeFacts
 */

/**
 * A Codex thread and where it continues: the saved workspace and app-server
 * endpoint, the resume arguments, which are otherwise the current
 * `codex resume` command for that endpoint, workspace and thread, and the
 * notice kept once native observation ended, when the case needs one.
 * @typedef {{
 *   sessionId: string,
 *   continuation: Omit<NonNullable<CodexSession["continuation"]>, "args"> & { args?: string[] },
 * }} CodexFacts
 */

/**
 * A Cursor chat by its native UUID and where it continues: the saved
 * workspace, the resume arguments, which are otherwise the current
 * `cursor-agent --workspace <workspace> --resume <id>` command, and the
 * session's own configuration scope when a chosen model saved one. The scope
 * is never part of the resume arguments.
 * @typedef {{
 *   sessionId: string,
 *   continuation: { workspace: string, args?: string[], configScope?: string },
 * }} CursorFacts
 */

/**
 * @param {ClaudeFacts} facts
 * @returns {(name: string) => ClaudeSession}
 */
export function claudeSession({
  sessionId,
  shortId = sessionId.slice(0, 8),
  name,
}) {
  return (title) => ({
    host: "claude",
    sessionId,
    shortId,
    name: name ?? title,
  });
}

/**
 * A Claude Code session hosted on claude.ai, at its own address there.
 * @param {string} sessionId its `session_…` ID
 * @returns {(name: string) => ClaudeCloudSession}
 */
export function claudeCloudSession(sessionId) {
  return (name) => ({
    host: "claude",
    location: "cloud",
    sessionId,
    name,
    url: `https://claude.ai/code/${sessionId}`,
  });
}

/** @param {ClaudeFacts | { cloud: string }} facts a local or a hosted session */
export const anyClaudeSession = (facts) =>
  "cloud" in facts ? claudeCloudSession(facts.cloud) : claudeSession(facts);

/**
 * A hosted Codex thread or an older local thread with no saved continuation.
 * @typedef {{ sessionId: string, location?: "cloud", hostedOutcomeReference?: string, continuation?: undefined }} CodexThreadFacts
 */

/**
 * @overload
 * @param {CodexFacts} facts
 * @returns {(name: string) => SavedCodexSession}
 */
/**
 * @overload
 * @param {CodexFacts | CodexThreadFacts} facts
 * @returns {(name: string) => CodexSession}
 */
/**
 * @param {CodexFacts | CodexThreadFacts} facts
 * @returns {(name: string) => CodexSession}
 */
export function codexSession(facts) {
  const { sessionId } = facts;
  if (!facts.continuation) {
    const { location, hostedOutcomeReference } = facts;
    return (name) => ({
      host: "codex",
      sessionId,
      name,
      ...(location === undefined ? {} : { location }),
      ...(hostedOutcomeReference === undefined
        ? {}
        : { hostedOutcomeReference }),
    });
  }
  const {
    workspace,
    endpoint,
    args = [
      "codex",
      "resume",
      "--remote",
      endpoint,
      "--cd",
      workspace,
      sessionId,
    ],
    notice,
  } = facts.continuation;
  return (name) => ({
    host: "codex",
    sessionId,
    name,
    continuation: {
      workspace,
      endpoint,
      args,
      ...(notice !== undefined && { notice }),
    },
  });
}

/**
 * @param {CodexFacts | CodexThreadFacts | { cloud: string }} facts a
 *   local thread or one hosted in Codex Cloud
 * @returns {(name: string) => CodexSession}
 */
export const anyCodexSession = (facts) =>
  "cloud" in facts
    ? (name) => ({
        host: "codex",
        location: "cloud",
        sessionId: facts.cloud,
        name,
      })
    : codexSession(facts);

/**
 * @param {CursorFacts} facts
 * @returns {(name: string) => CursorSession}
 */
export function cursorSession({
  sessionId,
  continuation: {
    workspace,
    args = ["cursor-agent", "--workspace", workspace, "--resume", sessionId],
    configScope,
  },
}) {
  return (name) => ({
    host: "cursor",
    sessionId,
    name,
    continuation: {
      workspace,
      args,
      ...(configScope !== undefined && { configScope }),
    },
  });
}

/**
 * A Cursor agent hosted in the cloud, at its address on cursor.com.
 * @param {string} sessionId its `bc-…` id
 * @param {string} [branch] the provider branch, when the confirmed agent has one
 * @returns {(name: string) => CursorCloudSession}
 */
export function cursorCloudSession(sessionId, branch) {
  return (name) => ({
    host: "cursor",
    location: "cloud",
    sessionId,
    name,
    url: `https://cursor.com/agents/${sessionId}`,
    ...(branch !== undefined && { branch }),
  });
}

/**
 * A local Cursor chat, or a hosted agent by `{ cloud, branch? }`.
 * @param {(Omit<CursorFacts, "sessionId"> & { sessionId?: string }) | { cloud: string, branch?: string }} facts
 * @returns {(name: string) => CursorSession | CursorCloudSession}
 */
export const anyCursorSession = (facts) =>
  "cloud" in facts
    ? cursorCloudSession(facts.cloud, facts.branch)
    : cursorSession({
        ...facts,
        sessionId: facts.sessionId ?? globalThis.crypto.randomUUID(),
      });

/**
 * A host session on its own, named by its ID unless stated.
 * @template {ClaudeSession | ClaudeCloudSession | CodexSession | CursorSession | CursorCloudSession} Session
 */
class HostSessionBuilder {
  /** @type {(name: string) => Session} */
  #session;
  /** @type {string} */
  #name;

  /**
   * @param {(name: string) => Session} session
   * @param {string} sessionId
   */
  constructor(session, sessionId) {
    this.#session = session;
    this.#name = sessionId;
  }

  /** @param {string} name the native session's name */
  named(name) {
    this.#name = name;
    return this;
  }

  /** @returns {Session} */
  please() {
    return this.#session(this.#name);
  }
}

// `makeMe.aHostSession`: choose the host and state its session facts.
export const hostSessionChoices = {
  /** @param {ClaudeFacts} facts */
  claude: (facts) =>
    new HostSessionBuilder(claudeSession(facts), facts.sessionId),
  /** @param {string} sessionId a hosted session's `session_…` ID */
  claudeCloud: (sessionId) =>
    new HostSessionBuilder(claudeCloudSession(sessionId), sessionId),
  /**
   * A Codex thread with its saved continuation, or a predecessor that kept
   * none.
   * @param {CodexFacts | CodexThreadFacts} facts
   */
  codex: (facts) =>
    new HostSessionBuilder(codexSession(facts), facts.sessionId),
  /** @param {CursorFacts} facts */
  cursor: (facts) =>
    new HostSessionBuilder(cursorSession(facts), facts.sessionId),
  /** @param {string} sessionId a hosted agent's `bc-…` id */
  cursorCloud: (sessionId) =>
    new HostSessionBuilder(cursorCloudSession(sessionId), sessionId),
};
