// What a cloud submission puts within the provider's reach. The controlled
// CLI copies the folder it starts in and bundles that folder's refs as it
// submits, because the folder is gone once the CLI closes.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";

export function installSubmissionCapture(binDir: string) {
  writeFileSync(
    path.join(binDir, "capture-submission.cjs"),
    `const fs = require("node:fs");
const home = require("node:os").homedir();
if (fs.existsSync(home + "/capture")) {
  fs.cpSync(process.cwd(), home + "/submission", {recursive:true});
  require("node:child_process").execFileSync(
    "git", ["bundle", "create", home + "/submission.bundle", "--all"]);
}
`,
  );
}

export function captureSubmission(home: string) {
  writeFileSync(path.join(home, "capture"), "");
}

const gitIn =
  (folder: string) =>
  (...args: string[]) =>
    execFileSync("git", args, {
      cwd: folder,
      encoding: "utf8",
      maxBuffer: 512 * 1024 * 1024,
    });

// The developer's work that no published revision holds, each in its own
// place in the checkout and each holding its own words.
export const unpublishedWork = {
  "another local branch": "marker-local-branch-5f1c",
  "an unpushed commit": "marker-unpushed-commit-8a2d",
  "a staged edit": "marker-staged-edit-b37e",
  "an unstaged edit": "marker-unstaged-edit-c94f",
  "an untracked file": "marker-untracked-file-d60a",
} as const;

export function leaveUnpublishedWork({ project }: StartOrigin) {
  const git = gitIn(project);
  const write = (file: string, text: string) => {
    writeFileSync(path.join(project, file), `${text}\n`);
  };
  const commit = (file: string, text: string) => {
    write(file, text);
    git("add", file);
    git("commit", "--quiet", "-m", text);
  };
  git("switch", "--quiet", "-c", "private-idea");
  commit("idea.txt", unpublishedWork["another local branch"]);
  git("switch", "--quiet", "main");
  commit("work.txt", unpublishedWork["an unpushed commit"]);
  write("work.txt", unpublishedWork["a staged edit"]);
  git("add", "work.txt");
  write("work.txt", unpublishedWork["an unstaged edit"]);
  write("notes.txt", unpublishedWork["an untracked file"]);
}

export function checkoutState(folder: string) {
  const git = gitIn(folder);
  return {
    head: git("symbolic-ref", "HEAD"),
    refs: git("for-each-ref", "--format=%(refname) %(objectname)"),
    index: git("ls-files", "--stage"),
    status: git("status", "--porcelain", "--untracked-files=all"),
    edits: git("diff"),
  };
}

// The published revision's own content, read from origin.
export function publishedContent({ origin }: StartOrigin, revision: string) {
  const git = gitIn(origin);
  return {
    tree: git("rev-parse", `${revision}^{tree}`).trim(),
    history: git("rev-list", revision),
  };
}

// The captured bundle, unpacked in a repository of its own.
export function unpackedBundle(home: string) {
  const folder = mkdtempSync(path.join(home, "unpacked-"));
  const git = gitIn(folder);
  git("init", "--quiet", "--bare");
  git(
    "fetch",
    "--quiet",
    path.join(home, "submission.bundle"),
    "+refs/*:refs/*",
  );
  return {
    refs: git("for-each-ref", "--format=%(refname) %(objectname)")
      .trim()
      .split("\n"),
    content: (revision: string) => ({
      tree: git("rev-parse", `${revision}^{tree}`).trim(),
      history: git("rev-list", "--all"),
    }),
    objects: () => git("cat-file", "--batch-all-objects", "--batch"),
  };
}

// The captured folder itself, as a provider reading files would find it.
export function capturedFolder(home: string) {
  const folder = path.join(home, "submission");
  const git = gitIn(folder);
  return {
    state: checkoutState(folder),
    origin: git("config", "--local", "--get-regexp", "^remote\\.").trim(),
    objects: () => git("cat-file", "--batch-all-objects", "--batch"),
    // Every file as text, Git's own files included.
    files: () =>
      execFileSync("find", [folder, "-type", "f"], { encoding: "utf8" })
        .trim()
        .split("\n")
        .map((file) => readFileSync(file, "latin1"))
        .join("\n"),
  };
}
