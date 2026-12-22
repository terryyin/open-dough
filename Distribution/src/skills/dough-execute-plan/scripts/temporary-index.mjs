// Git composed in a temporary index, so a workspace's own index stays as it is.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gitExecutable } from "./git-executable.mjs";
import { exec } from "./publication-git.mjs";

// Resolves to what `use({ run, index, directory })` does. `run` starts Git in
// the workspace bound to the file `index`, which does not exist yet;
// `directory` holds it and any other scratch file, and is removed afterwards.
export async function withTemporaryIndex(workspace, use) {
  const executable = await gitExecutable({ cwd: workspace });
  const directory = mkdtempSync(join(tmpdir(), "dough-index-"));
  const index = join(directory, "index");
  const options = {
    cwd: workspace,
    env: { ...process.env, GIT_INDEX_FILE: index },
  };
  const run = (...args) => exec(executable, args, options);
  try {
    return await use({ run, index, directory });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
