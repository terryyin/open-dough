// A real local origin whose default branch holds a published repository's
// backlog and files, so a Git read routed to it (./fixtureOriginRoute.ts)
// finds the same trunk the fake GitHub answers for.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { committedHistoryAnswers } from "../committedHistoryAnswers.ts";
import { backlogPath } from "../publishedOriginBasics.ts";

export type PublishedOrigin = {
  readonly origin: string;
  readonly revision: string;
};

const origins: string[] = [];
// Each publication is its own commit, even of the same contents, as each
// synthetic revision it replaces was distinct.
let publications = 0;
process.once("exit", () => {
  for (const origin of origins)
    rmSync(origin, { recursive: true, force: true });
});

// The author and committer of every fixture commit, at one fixed time, so
// the same history gives the same SHAs in every origin.
export const fixtureCommitter = {
  name: "Fixture Committer",
  email: "fixture@example.com",
  date: "2026-01-01T00:00:00Z",
};

const commitEnv = {
  ...process.env,
  GIT_AUTHOR_NAME: fixtureCommitter.name,
  GIT_AUTHOR_EMAIL: fixtureCommitter.email,
  GIT_COMMITTER_NAME: fixtureCommitter.name,
  GIT_COMMITTER_EMAIL: fixtureCommitter.email,
  GIT_AUTHOR_DATE: fixtureCommitter.date,
  GIT_COMMITTER_DATE: fixtureCommitter.date,
};

export function publishedCommitAnswer(
  published: PublishedOrigin | undefined,
  sha: string,
) {
  if (published === undefined || !/^[0-9a-f]{40}$/.test(sha)) return undefined;
  try {
    return committedHistoryAnswers(published.origin).commit(sha);
  } catch {
    return undefined;
  }
}

// A trunk's earlier history: empty commits, oldest first, each the parent
// of the next, and the published commit's subject.
export type TrunkAncestry = {
  readonly ancestors: readonly string[];
  readonly headMessage: string;
};

type Git = (...args: string[]) => string;

function gitIn(origin: string): Git {
  return (...args) =>
    execFileSync("git", ["-C", origin, ...args], {
      env: commitEnv,
      encoding: "utf8",
    }).trim();
}

// Commits each ancestor message as `fixtureCommitter`; returns their SHAs,
// oldest first.
function commitAncestors(git: Git, messages: readonly string[]): string[] {
  return messages.map((message) => {
    git("commit", "--quiet", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  });
}

// The SHAs `ancestry`'s ancestors have in any origin, oldest first.
export function ancestorRevisions(ancestry: TrunkAncestry): string[] {
  const repo = mkdtempSync(path.join(tmpdir(), "dough-ancestry-"));
  try {
    const git = gitIn(repo);
    git("init", "--quiet");
    return commitAncestors(git, ancestry.ancestors);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

// Commits `backlog` at the backlog path (an empty one when not given, none
// when null) and every file in `files` (which win over the backlog path) as
// the published commit on `branch`, after `ancestry`'s commits when given.
export function commitPublishedOrigin(published: {
  readonly branch: string;
  readonly backlog?: string | null;
  readonly files?: Readonly<Record<string, string>>;
  readonly ancestry?: TrunkAncestry | undefined;
}): PublishedOrigin {
  const origin = mkdtempSync(path.join(tmpdir(), "dough-published-origin-"));
  origins.push(origin);
  const git = gitIn(origin);
  git("init", "--quiet", "-b", published.branch);
  commitAncestors(git, published.ancestry?.ancestors ?? []);
  const { backlog = "" } = published;
  const contents = {
    ...(backlog === null ? {} : { [backlogPath]: backlog }),
    ...published.files,
  };
  for (const [file, body] of Object.entries(contents)) {
    mkdirSync(path.dirname(path.join(origin, file)), { recursive: true });
    writeFileSync(path.join(origin, file), body);
  }
  git("add", "--all");
  publications += 1;
  git(
    "commit",
    "--quiet",
    "--allow-empty",
    "-m",
    published.ancestry?.headMessage ??
      `Publish fixture ${String(publications)}`,
  );
  return { origin, revision: git("rev-parse", "HEAD") };
}
