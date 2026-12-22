// Interactive resume of one stored Cursor session, run inside the Cursor
// runner rather than the dashboard server. The process is the current
// resume command for the stored id and workspace
// (`cursor-agent --cwd <path> --resume <uuid>`), including when the saved
// args still say `--workspace`. After the conversation loads, the observed
// prompt is `→ Add a follow-up` or `→ Plan, search, build anything`.
// The boxed composer admits the terminal the same way, even when the
// cursor is hidden. The screen
// does not include the uuid. The result declares keep: closing the socket
// leaves this process running, including when the screen is the follow-up
// prompt, and a later terminal for the session joins it. A launch that
// already kept a client is joined instead of started again. Closing the
// dashboard does not hang this process up. It runs in the developer's shell
// environment (`../../developerShellEnvironment.ts`).
import { spawn as spawnPty, type IPty } from "@lydell/node-pty";
import { isCursorRunnerSession } from "../../../src/hostSession.ts";
import type { LaunchHost } from "../../launchHosts.ts";
import { developerShellEnvironment } from "../../developerShellEnvironment.ts";
import { HostOperationFailure } from "../../hostLaunch.ts";
import { showsFollowUpLine } from "./idleScreen.ts";
import { cursorAgent } from "./exec.ts";
import { cursorResumeFlags } from "./command.ts";
import { recordedCursorSessionScope } from "./sessionScope.ts";

export const cursorTerminalSize = { cols: 80, rows: 24 } as const;

// Launch types when the follow-up line is present, including under a working
// paint. Recovery passes idleComposer on keep to require the idle composer.
export function cursorReady(screen: string): boolean {
  return showsFollowUpLine(screen);
}

// Attach and an instructed launch share this declaration. The empty composer
// text admits the terminal. A detached client stays, including on that prompt.
export const cursorKeptTerminal = {
  ready: cursorReady,
};

export function spawnCursorPty(
  command: string,
  args: readonly string[],
  cwd: string,
  size: { readonly cols: number; readonly rows: number },
  environment?: Readonly<Record<string, string>>,
): IPty {
  return spawnPty(command, [...args], {
    name: "xterm-256color",
    cwd,
    env: { ...developerShellEnvironment(process.env), ...environment },
    cols: size.cols,
    rows: size.rows,
  });
}

export const attachCursor: NonNullable<LaunchHost["attach"]> = (
  ...[session, , size]
) => {
  if (!isCursorRunnerSession(session)) {
    throw new Error("This is not a Cursor session.");
  }
  const { continuation } = session;
  const scope = recordedCursorSessionScope(continuation.configScope);
  if (scope.kind === "unavailable") {
    throw new HostOperationFailure(scope.explanation);
  }
  return {
    pty: spawnCursorPty(
      cursorAgent,
      cursorResumeFlags(continuation.workspace, session.sessionId),
      continuation.workspace,
      size,
      scope.kind === "ready" ? scope.environment : undefined,
    ),
    keep: true,
    ...cursorKeptTerminal,
  };
};
