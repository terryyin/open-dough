// The Git side of a claim commit: exactly the claim's own paths, composed in a
// copy of the index. A draft the workspace holds stays in its working tree
// throughout, so no failure or interruption can lose it, and whatever else it
// holds beyond the committed text is a pending edit afterwards.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { git } from "./publication-git.mjs";
import { withTemporaryIndex } from "./temporary-index.mjs";

async function ownIndex(workspace) {
  const args = ["rev-parse", "--path-format=absolute", "--git-path", "index"];
  return (await git(workspace, ...args)).stdout.replace(/\n$/, "");
}

// Commits `files` over HEAD with `commitArgs`, leaving the workspace's own
// index and every other path as they are. A file with `content` is committed
// with that text whatever its working copy holds; any other as its working
// copy stands.
export const commitOnly = (workspace, files, commitArgs) =>
  withTemporaryIndex(workspace, async ({ run, index, directory }) => {
    copyFileSync(await ownIndex(workspace), index);
    // Drops staged changes from the copy and keeps its file stat cache.
    await run("read-tree", "-m", "HEAD");
    await run("add", "--", ...files.map(({ path }) => path));
    const text = join(directory, "content");
    for (const { path, content } of files) {
      if (
        content === undefined ||
        readFileSync(join(workspace, path), "utf8") === content
      )
        continue;
      writeFileSync(text, content);
      const blob = await run("hash-object", "-w", "--path", path, text);
      const [mode] = (await run("ls-files", "-s", "--", path)).stdout.split(
        " ",
      );
      const entry = `${mode},${blob.stdout.trim()},${path}`;
      await run("update-index", "--cacheinfo", entry);
    }
    await run("commit", ...commitArgs);
  });

// The paths the claim commit `sha` changed.
export async function claimPaths(workspace, sha) {
  const { stdout } = await git(
    workspace,
    "diff-tree",
    "-r",
    "--no-commit-id",
    "--no-renames",
    "--name-only",
    "-z",
    sha,
  );
  return stdout.split("\0").filter(Boolean);
}

// The workspace's own index holds `paths` as `revision` has them; whatever else
// is staged stays staged. Given no path, Git would reset the whole index.
export async function indexPaths(workspace, revision, paths) {
  if (paths.length > 0)
    await git(workspace, "reset", "-q", revision, "--", ...paths);
}
