// The subprocess that runs an installed skill's start command
// (`runStartCommand`), and the call a start makes of it (`StartCall`): the
// launch's own command when it supplies one. The workflows supply the
// arguments; their command adapters read the output.

import { spawn } from "node:child_process";
import type { LocalFolder } from "./localFolder.ts";

// The command's captured stdout and stderr once it ends, or undefined for one
// that could not run. Callers choose which stream their result reader uses.
export type StartCommandOutput = {
  readonly stdout: string;
  readonly stderr: string;
};

export function runStartCommand(
  script: string,
  args: readonly string[],
  project: LocalFolder,
  operation: "start" | "continue" | "draft" = "start",
  noteWorker: (pid: number) => Promise<void> = async () => {},
  env: NodeJS.ProcessEnv = process.env,
): Promise<StartCommandOutput | undefined> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, operation, ...args], {
      cwd: project.path,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const noted =
      child.pid === undefined ? Promise.resolve() : noteWorker(child.pid);
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", () => {
      void noted.then(() => {
        resolve(undefined);
      });
    });
    child.on("close", () => {
      void noted.then(() => {
        resolve({ stdout, stderr });
      });
    });
  });
}

// The installed start command a start calls, `runStartCommand` unless
// supplied, and where it notes the command's worker process.
export type StartCall = {
  readonly command?: typeof runStartCommand | undefined;
  readonly noteWorker?: ((pid: number) => Promise<void>) | undefined;
};

// The output of the start's command for these arguments.
export function callStartCommand(
  { command = runStartCommand, noteWorker }: StartCall,
  script: string,
  args: readonly string[],
  project: LocalFolder,
  operation: Parameters<typeof runStartCommand>[3],
  env?: NodeJS.ProcessEnv,
): Promise<StartCommandOutput | undefined> {
  return command(script, args, project, operation, noteWorker, env);
}
