// The public Claude Code boundary. Native commands, instruction grammar,
// listing parsing, launch verification and rename interaction remain private
// to this host.
import path from "node:path";
import type { HostSession } from "../src/agentLaunch.ts";
import { isCloudSession } from "../src/hostSession.ts";
import { fixedSubmissionFolder } from "./fixedSubmissionFolder.ts";
import { closeClaudeCloudClients } from "./hosts/claude/cloud.ts";
import type { LaunchHost } from "./launchHosts.ts";
import {
  claudeExecutionStartRefusal,
  launchClaude,
} from "./hosts/claude/launch.ts";
import {
  attachClaude,
  observeClaudeSessions,
  removeClaude,
  stopClaude,
} from "./hosts/claude/runtime.ts";
import { renameInClaudeCode } from "./hosts/claude/rename.ts";
import { claudeLaunchedSessions } from "./hosts/claude/verification.ts";
import { hostDescriptions } from "../src/hostDescription.ts";

function nativeAlias(session: HostSession): string {
  if (session.host !== "claude" || isCloudSession(session)) {
    throw new Error("This is not a Claude Code session on this machine.");
  }
  return session.shortId;
}

export const claudeHost: LaunchHost = {
  name: hostDescriptions.claude.name,
  description: hostDescriptions.claude,
  installedSkillPath: (project, skill, ...segments) =>
    path.join(project.path, ".claude", "skills", skill, ...segments),
  executionStartRefusal: claudeExecutionStartRefusal,
  launch: launchClaude,
  submissionFolder: (source) => fixedSubmissionFolder("claude", source),
  launchedSessions: claudeLaunchedSessions,
  sessions: observeClaudeSessions,
  attach: (session, folder, size) => ({
    pty: attachClaude(nativeAlias(session), folder, size),
  }),
  rename: renameInClaudeCode,
  stop: (session, folder, signal) =>
    stopClaude(nativeAlias(session), folder, signal),
  doneStop: (session, folder, signal) =>
    stopClaude(nativeAlias(session), folder, signal),
  remove: (session, folder, signal) =>
    removeClaude(nativeAlias(session), folder, signal),
  close: closeClaudeCloudClients,
};
