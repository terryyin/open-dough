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

// Grok Build submits this positional text as the interactive session's
// initial prompt. `--verbatim` sends it unchanged. `--` stops a leading
// dash from being parsed as a flag. The dashboard does not type or paste it.
export function cursorInitialPromptArgs(prompt: string): readonly string[] {
  return ["--verbatim", "--", prompt];
}
