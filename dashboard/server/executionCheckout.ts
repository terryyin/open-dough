// Resolves a project's configured execution checkout.
// The shown form retains ~ while the process path expands it on this machine.
// A checkout stands for its project only at its own Git root.
import { realpath } from "node:fs/promises";
import type { PublishedSource } from "../src/publishedSource.ts";
import { runGit, type GitCall } from "./gitRunner.ts";
import { localFolder, type LocalFolder } from "./localFolder.ts";
import { configuredProject } from "./projectConfiguration.ts";

export function executionCheckout(source: PublishedSource): LocalFolder {
  const project = configuredProject(source.id);
  if (project === undefined)
    throw new Error(`Unknown configured project: ${source.id}`);
  return localFolder(project.localPath);
}

// Git can expand a checkout shorthand like @{-1}. A configured branch must
// be a literal name, both when discovered and when used to publish.
export async function isLiteralBranchName(branch: string, call: GitCall) {
  const { stdout } = await runGit(
    ["check-ref-format", "--branch", branch],
    call,
  );
  return stdout.trimEnd() === branch;
}

// Why `directory` cannot stand for this project's own checkout: its Git
// walks up to a parent checkout's history.
export async function checkoutRootProblem(
  directory: string,
  call: GitCall,
): Promise<string | undefined> {
  return (await realpath(
    (await runGit(["rev-parse", "--show-toplevel"], call)).stdout.trim(),
  )) === (await realpath(directory))
    ? undefined
    : "The execution checkout no longer points to this project's Git root.";
}
