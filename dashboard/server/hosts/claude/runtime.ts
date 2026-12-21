// The Claude Code host commands for the local launch boundary, each a fixed
// `claude` argument array held here and run in the execution checkout:
// `claude --bg` for a launch, whose name and instruction `./launch.ts`
// supplies, Claude Code's own session listing, which confirms a launch and
// answers each recorded session's state, `claude stop` or, for an exited
// session, `claude rm` for Mark as done (`../../doneMarks.ts`), and `claude
// attach` through a PTY (`execFile` cannot host its interactive terminal) for
// the terminal boundary (`../../agentTerminals.ts`). Raw stderr stays private.
// Each runs in the developer's shell environment
// (`../../developerShellEnvironment.ts`).

import { execFile, type ExecException } from "node:child_process";
import { access, constants, stat } from "node:fs/promises";
import path from "node:path";
import { spawn as spawnPty, type IPty } from "@lydell/node-pty";
import type { LaunchRecord } from "../../../src/agentLaunch.ts";
import { isCloudSession } from "../../../src/hostSession.ts";
import {
  HostOperationFailure,
  type SessionObservation,
} from "../../hostLaunch.ts";
import { developerShellEnvironment } from "../../developerShellEnvironment.ts";
import type { LocalFolder } from "../../localFolder.ts";
import { parsedListing, type ListedSession } from "./listing.ts";

const command = "claude";

// Establish absence in the native launch environment without running Claude.
export async function claudeExecutableMissing(
  folder: LocalFolder,
  environment: NodeJS.ProcessEnv,
): Promise<boolean> {
  const env = developerShellEnvironment(environment);
  const cwd = path.resolve(folder.path);
  const checkoutPrefix = path.join(cwd, path.sep);
  let candidateInCheckout = false;
  for (const directory of (env["PATH"] ?? "/usr/bin:/bin").split(
    path.delimiter,
  )) {
    const executable = path.resolve(cwd, directory, command);
    try {
      await access(executable, constants.X_OK);
      if ((await stat(executable)).isFile()) return false;
    } catch {
      // Continue looking in the remaining PATH entries.
    }
    candidateInCheckout ||= executable.startsWith(checkoutPrefix);
  }
  // The checkout can supply an executable that is unresolved before creation.
  if (!candidateInCheckout) return true;
  try {
    return (await stat(cwd)).isDirectory();
  } catch {
    return false;
  }
}

type ClaudeRun = {
  readonly error: ExecException | null;
  readonly stdout: string;
  readonly stderr: string;
};

// One `claude` invocation in the execution checkout, settled whatever its exit.
// Its stdin is closed at once: a background launch never reads it.
function execClaude(
  args: readonly string[],
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<ClaudeRun> {
  return new Promise((resolve) => {
    const child = execFile(
      command,
      [...args],
      {
        cwd: folder.path,
        env: developerShellEnvironment(process.env),
        signal,
        maxBuffer: 8 * 1024 * 1024,
        encoding: "utf8",
      },
      (error, stdout, stderr) => {
        resolve({ error, stdout, stderr });
      },
    );
    child.stdin?.end();
  });
}

// `claude --bg --name <name> [--model <alias>] [--effort <level>]
// --disallowedTools Artifact [-- <instruction>]` in the execution checkout: one
// background session, whose short id it prints. With no instruction the
// session starts without a first prompt; with no model, Claude Code's own
// model setting applies. A new launch always
// records an effort (`../../agentLaunchAccept.ts`); only an attempt recorded
// without one starts at Claude Code's own effort setting. A passed effort
// applies to this session only.
export function startClaudeInBackground(
  name: string,
  {
    instruction,
    model,
    effort,
  }: {
    readonly instruction: string | undefined;
    readonly model: string | undefined;
    readonly effort: string | undefined;
  },
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<ClaudeRun> {
  return execClaude(
    [
      "--bg",
      "--name",
      name,
      ...(model === undefined ? [] : ["--model", model]),
      ...(effort === undefined ? [] : ["--effort", effort]),
      // Without the Artifact tool's definition the session and the workers it
      // starts carry a smaller tool set. The tool list takes several values,
      // so `--` ends it before the instruction.
      "--disallowedTools",
      "Artifact",
      ...(instruction === undefined ? [] : ["--", instruction]),
    ],
    folder,
    signal,
  );
}

// `claude attach <short id>` in the execution checkout, in a terminal of this
// size: the only interactive process this dashboard runs. Ending it detaches
// only; the session keeps running.
export function attachClaude(
  shortId: string,
  folder: LocalFolder,
  size: { readonly cols: number; readonly rows: number },
): IPty {
  return spawnPty(command, ["attach", shortId], {
    name: "xterm-256color",
    cwd: folder.path,
    env: developerShellEnvironment(process.env),
    cols: size.cols,
    rows: size.rows,
  });
}

// `claude stop <short id>` in the execution checkout, for a session Mark as done
// ends; Claude Code keeps its conversation.
export async function stopClaude(
  shortId: string,
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<void> {
  const result = await execClaude(["stop", shortId], folder, signal);
  if (result.error !== null || signal.aborted)
    throw new Error("The native stop could not be confirmed.");
}

// `claude rm <short id>` in the execution checkout, for an exited session Mark as
// done removes from Claude Code's jobs. The short id alone: never a flag that
// discards commits or removes a worktree. A failure names its one cause: the
// folder exists, so `ENOENT` is the missing executable, as for a launch
// (`./launch.ts`); what made Claude Code refuse is not read from its stderr.
export async function removeClaude(
  shortId: string,
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<void> {
  const { error } = await execClaude(["rm", shortId], folder, signal);
  if (error === null && !signal.aborted) return;
  throw new HostOperationFailure(
    signal.aborted
      ? "Claude Code did not answer within 10 seconds."
      : error?.code === "ENOENT"
        ? "Claude Code is not installed where this dashboard runs."
        : "Claude Code refused to remove the session.",
  );
}

// `claude agents --json --all`, parsed by `./listing.ts`.
const listingArgs = ["agents", "--json", "--all"] as const;

// The last listing printed and what it parsed to: a listing printed the same
// again is not parsed again.
let lastListing:
  | {
      readonly stdout: string;
      readonly parsed: readonly ListedSession[] | undefined;
    }
  | undefined;

function parsedOnce(stdout: string): readonly ListedSession[] | undefined {
  if (lastListing?.stdout !== stdout)
    lastListing = { stdout, parsed: parsedListing(stdout) };
  return lastListing.parsed;
}

// Every session Claude Code lists, running or not, as it answers in the
// execution checkout, or undefined when its listing could not be read. Both a
// launch's confirmation and a read of the launch records ask this.
export async function claudeSessions(
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<readonly ListedSession[] | undefined> {
  const listing = await execClaude(listingArgs, folder, signal);
  return listing.error || signal.aborted
    ? undefined
    : parsedOnce(listing.stdout);
}

// One machine-wide listing answers only the recorded conversations requested.
// Listing failure says nothing about existence; a readable omission confirms
// absence. Native launch and rename confirmation reuse the private listing.
export async function observeClaudeSessions(
  records: readonly LaunchRecord[],
  folder: LocalFolder,
  signal: AbortSignal,
): Promise<readonly SessionObservation[]> {
  // The local listing knows nothing of hosted sessions.
  const local = records.filter(({ session }) => !isCloudSession(session));
  return local.length === 0
    ? []
    : claudeObservations(local, await claudeSessions(folder, signal));
}

// The recorded conversations as one listing answers them: each listed one's
// state, an omitted one unavailable, and every one unknown without a listing.
export function claudeObservations(
  records: readonly LaunchRecord[],
  listed: readonly ListedSession[] | undefined,
): readonly SessionObservation[] {
  const states = new Map<string, ListedSession["sessionState"]>();
  for (const entry of listed ?? [])
    if (!states.has(entry.session.sessionId))
      states.set(entry.session.sessionId, entry.sessionState);
  return records.map(({ session }) => ({
    session,
    sessionState:
      listed === undefined
        ? { kind: "unknown" }
        : (states.get(session.sessionId) ?? { kind: "unavailable" }),
  }));
}
