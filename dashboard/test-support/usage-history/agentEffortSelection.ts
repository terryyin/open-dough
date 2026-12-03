// Test-side reader for the public agent-effort selection output. These types
// are the output contract, independent of production report types.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { renderAgentEffort } from "../../server/agentEffortCommand.ts";

const command = path.resolve("dashboard/server/compareAgentEffort.ts");

export type ListedTask = {
  id: string;
  host: "codex" | "claude";
  sessionId: string;
  rootTurnId?: string;
  identity?: string;
  launchedAt?: string;
};
export type ListedCursorFamily = {
  host: "cursor";
  id: string;
  root: string;
  directory: string;
};
export type SelectionCatalog<Entry> = {
  format: "agent-effort-v1";
  selections: Entry[];
};
export type ReportedSelection = {
  selection: {
    from: string | null;
    until: string | null;
    boundary: string;
    appliedBoundary?: {
      kind: string;
      from: string | null;
      until: string | null;
      nativeTurnBoundary: string | null;
    };
  };
  gaps: string[];
};

function effortArguments(home: string, args: string[]) {
  return [
    "--home",
    home,
    "--codex-root",
    path.join(home, "native"),
    "--claude-root",
    path.join(home, "claude"),
    ...args,
  ];
}

/** Runs the CLI process for exit, output and working-directory behavior. */
export function effortCli(home: string, args: string[], cwd?: string) {
  return spawnSync(
    process.execPath,
    [command, ...effortArguments(home, args)],
    {
      encoding: "utf8",
      cwd,
      env: { ...process.env, HOME: home },
    },
  );
}

export function effortOutput(home: string, args: string[]) {
  return renderAgentEffort(effortArguments(home, args));
}

export function cursorEffortOutput(
  home: string,
  roots: string[],
  args: string[],
) {
  return effortOutput(home, [
    "--host",
    "cursor",
    ...roots.flatMap((root) => ["--cursor-root", root]),
    ...args,
  ]);
}

export function succeeded(run: ReturnType<typeof effortCli>) {
  if (run.status !== 0) throw new Error(`CLI failed: ${run.stderr}`);
  return run.stdout;
}
export const listedTasks = (stdout: string) =>
  JSON.parse(stdout) as SelectionCatalog<ListedTask>;
export const listedCursorFamilies = (stdout: string) =>
  JSON.parse(stdout) as SelectionCatalog<ListedCursorFamily>;
export const readableListing = <Entry>(stdout: string) =>
  JSON.parse(stdout) as Entry[];
export const reportedSelection = (stdout: string) =>
  JSON.parse(stdout) as ReportedSelection;
