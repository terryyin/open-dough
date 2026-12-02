// Real Git worktrees for review, off the bare origin in startOrigin.ts.
// Fixtures cover uncommitted changes, trunk integration, nested files and large
// diffs; cases remain in ../review/story-review*.spec.ts.

import { execFileSync } from "node:child_process";
import path from "node:path";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { withLocalState } from "../../../Distribution/tests/support/repository-local-state.mjs";
import type { StartOrigin } from "./startOrigin.ts";
import type { StartRepository } from "./startOriginPreparation.ts";

export const branch = "claude/story-a";

export const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

// Lines enough for a small edit to stay a rename.
export const lines = (word: string, count = 12) =>
  [...Array(count).keys()].map((line) => `${word} ${String(line)}\n`).join("");

// The unstaged edit's added line, too long for the review to show unscrolled.
export const wideLine = `more ${"wide ".repeat(80)}`;

// Where Story A's linked worktree is checked out, on `branch`.
const storyWorkspace = (project: string) =>
  path.join(project, ".worktrees", "story-a");

// Story A's worktree as the review finds it, from an origin started with a
// declared Story A workspace, and the queued trunk's revision `base`; with
// ./storyAReviewRepository.ts or `admissionRepository`, also the trunk commit
// the story merged, the review's baseline, and the later one.
export function storyWorktree(origin: StartOrigin) {
  return {
    workspace: storyWorkspace(origin.project),
    get base() {
      return origin.revision("base");
    },
    get merged() {
      return origin.revision("merged");
    },
    get later() {
      return origin.revision("later");
    },
  };
}

// Story A's worktree declared straight off the queued trunk's revision
// `base`; consumers add the story's revisions.
export const storyFromBase = () =>
  queuedReadyRepository().withWorkspace(branch, { from: "base" });

// Story A's worktree straight off trunk, with nothing the story changed.
export const unchangedRepository: StartRepository = storyFromBase().please();

// Admission: one story commit merged with trunk revision `merged`, the
// review's baseline, and an edit, while trunk's `later` stays unfetched.
export const admissionRepository: StartRepository = withLocalState(
  storyFromBase()
    .withRevision("merged")
    .withRevision("later", { fetched: false })
    .withUnpublishedRevision("story file", {
      files: { "story.txt": "story\n" },
    })
    .withUnpublishedRevision("merge trunk", {
      parents: ["story file", "merged"],
    })
    .please(),
  { unstaged: { "story.txt": "story\nedited\n" } },
);

// Revision `landed`, the story's first slice, is on trunk; the story's
// later commit and edit are not.
export const landedRepository: StartRepository = withLocalState(
  queuedReadyRepository()
    .withRevision("trunk file", { files: { "edited.txt": lines("edited") } })
    .withRevision("landed", { files: { "landed.txt": "landed slice\n" } })
    .withWorkspace(branch, { from: "landed" })
    .withUnpublishedRevision("later slice", {
      files: { "later.txt": "later slice\n" },
    })
    .please(),
  { unstaged: { "edited.txt": `${lines("edited")}more\n` } },
);

// Published nested changes include a cross-folder rename leaving a sibling
// unchanged. The tree's syntax case supplies its added source.
export const nestedRepository = (addedSource = "added\n") =>
  queuedReadyRepository()
    .withRevision("trunk files", {
      files: {
        "dashboard/src/b.ts": lines("b"),
        "dashboard/server/c.ts": lines("c"),
        "README.md": lines("readme"),
        "old/a.ts": lines("a"),
        "old/kept.ts": lines("kept"),
      },
    })
    .withRevision("nested changes", {
      remove: ["dashboard/server/c.ts", "old/a.ts"],
      files: {
        "dashboard/src/a.tsx": addedSource,
        "dashboard/src/b.ts": `${lines("b")}more\n`,
        "README.md": `${lines("readme")}more\n`,
        "docs/adrs/drafts/0009-tree.md": "tree\n",
        "new/a.ts": lines("a"),
      },
    })
    .withWorkspace(branch, { from: "nested changes" })
    .please();

// What Git says of the worktree's own index and files.
export const observed = (workspace: string) => ({
  status: git(workspace, "status", "--porcelain=v1", "--ignored"),
  staged: git(workspace, "diff", "--cached", "--name-status"),
});

// Default diff context omits lines around two distant edits.
export const expandContextFile = "expand-context.txt";

export function expandContextLines(word: string, count: number) {
  return [...Array(count).keys()]
    .map((line) => `${word} ${String(line + 1)}\n`)
    .join("");
}

// One modified file has separated hunks and omitted trailing context.
export const expandContextRepository = queuedReadyRepository()
  .withRevision("trunk files", {
    files: { [expandContextFile]: expandContextLines("line", 160) },
  })
  .withRevision("two distant edits", {
    files: {
      [expandContextFile]: expandContextLines("line", 160)
        .replace("line 54\n", "changed fifty-four\n")
        .replace("line 127\n", "changed one-twenty-seven\n"),
    },
  })
  .withWorkspace(branch, { from: "two distant edits" })
  .please();
