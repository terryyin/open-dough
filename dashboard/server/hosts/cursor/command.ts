// Current Grok Build argv. A new session is created with `--session-id`.
// A recorded session resumes with `--resume`. Both use `--cwd`.

export function cursorCreateFlags(
  workspace: string,
  sessionId: string,
): readonly string[] {
  return ["--session-id", sessionId, "--cwd", workspace];
}

export function cursorResumeFlags(
  workspace: string,
  sessionId: string,
): readonly string[] {
  return ["--cwd", workspace, "--resume", sessionId];
}
