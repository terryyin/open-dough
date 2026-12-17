// Ordinary native resume, using only the persisted conversation identity/context.
import { spawn as spawnPty } from "@lydell/node-pty";
import type { LaunchHost } from "../../launchHosts.ts";
import { savedWorkspaceState } from "../../sessionWorkspace.ts";
import { developerShellEnvironment } from "../../developerShellEnvironment.ts";

export const attachCodex: NonNullable<LaunchHost["attach"]> = (
  ...[session, folder, size]
) => {
  if (session.host !== "codex")
    throw new Error("Expected a Codex conversation.");
  const resume = (cwd: string, target: string[]) =>
    spawnPty(
      "codex",
      ["resume", ...target, "--no-alt-screen", session.sessionId],
      {
        name: "xterm-256color",
        cwd,
        env: developerShellEnvironment(process.env),
        cols: size.cols,
        rows: size.rows,
      },
    );
  if (session.location === "cloud")
    return { pty: resume(folder.path, ["--cloud"]), ready };
  if (session.continuation === undefined)
    throw new Error("This Codex conversation has no saved endpoint.");
  const continuation = session.continuation;
  const workspace = savedWorkspaceState(session);
  if (workspace.kind !== "available")
    return { workspaceUnavailable: workspace };
  const startupFailure = () => {
    const observed = savedWorkspaceState(session);
    return observed.kind === "available" ? undefined : observed;
  };
  let pty;
  try {
    pty = resume(continuation.workspace, [
      "--remote",
      continuation.endpoint,
      "--cd",
      continuation.workspace,
    ]);
  } catch (error) {
    const workspaceUnavailable = startupFailure();
    if (workspaceUnavailable !== undefined) return { workspaceUnavailable };
    throw error;
  }
  return { pty, startupFailure, ready };
};

function ready(screen: string, cursorVisible: boolean) {
  // Completed resume frames remove the provisional startup message and
  // expose the configured composer cursor. Modal/disabled views hide it.
  return (
    cursorVisible &&
    /^\s*›/m.test(screen) &&
    !/^\s*(?:Resuming session(?:…|\.\.\.)|Input disabled\.)\s*$/m.test(screen)
  );
}
