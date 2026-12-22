// What a cloud submission's checkout holds (`./submissionCheckout.ts`): the
// published target at one revision, copied from the project's Review
// repository and never read from the developer's checkout, with nothing in it
// that names either repository.
import { existsSync } from "node:fs";
import path from "node:path";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  defaultGitOutputLimit,
  fetchGitTransport,
  runGit,
  runGitUntilClosed,
  type GitCall,
} from "./gitRunner.ts";
import { githubGitOrigin } from "./githubGitTransport.ts";
import {
  ensureReviewRepository,
  syncedReviewRepository,
} from "./reviewRepositoryStorage.ts";

// Variables that would point Git at another repository than its folder's.
const repositoryLocations = [
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  "GIT_COMMON_DIR",
  "GIT_DIR",
  "GIT_GRAFT_FILE",
  "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY",
  "GIT_REPLACE_REF_BASE",
  "GIT_SHALLOW_FILE",
  "GIT_WORK_TREE",
] as const;

const unset = (names: readonly string[]) =>
  Object.fromEntries(names.map((name) => [name, undefined]));

// `environment` for a client whose repository is the folder it starts in.
export const inOwnRepository = (
  environment: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv => ({ ...environment, ...unset(repositoryLocations) });

// The developer's own Git configuration, templates, hooks and filters take no
// part in building the checkout.
const isolatedEnvironment = {
  ...unset([
    ...repositoryLocations,
    "GIT_CONFIG_COUNT",
    "GIT_CONFIG_PARAMETERS",
    "GIT_TEMPLATE_DIR",
  ]),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_ATTR_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
};
const isolatedConfiguration = [
  "core.attributesFile=/dev/null",
  "core.excludesFile=/dev/null",
  // A reflog entry would name the repository the commits came from.
  "core.logAllRefUpdates=false",
  "gc.auto=0",
  "maintenance.auto=false",
  "protocol.version=2",
].flatMap((setting) => ["-c", setting]);

// Lists every object of a full history, one ID per line.
const objectListLimit = 256 * 1024 * 1024;

// The Review repository, holding `revision`.
async function publishedHistory(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<string> {
  const repository = await ensureReviewRepository(source, signal);
  const call = { cwd: repository, signal, maxBuffer: defaultGitOutputLimit };
  const present = ["cat-file", "-e", `${revision}^{commit}`];
  try {
    await runGit(present, call);
  } catch {
    signal.throwIfAborted();
    await syncedReviewRepository(source, signal);
    await runGit(present, call);
  }
  return repository;
}

export async function buildPublishedOnly(
  folder: string,
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<void> {
  const history = await publishedHistory(source, revision, signal);
  const call: GitCall = {
    cwd: folder,
    signal,
    env: isolatedEnvironment,
    maxBuffer: defaultGitOutputLimit,
  };
  const git = (...args: string[]) =>
    runGitUntilClosed([...isolatedConfiguration, ...args], call);
  await git("init", "--quiet", "--template=", `--initial-branch=${source.ref}`);
  await git("config", "remote.origin.url", githubGitOrigin(source.repository));
  // Fetching, unlike a local clone, copies only what the revision reaches.
  await fetchGitTransport(
    [
      ...isolatedConfiguration,
      "fetch",
      "--quiet",
      "--no-tags",
      "--no-write-fetch-head",
      "--refmap=",
      history,
      `${revision}:refs/remotes/origin/${source.ref}`,
    ],
    call,
  );
  await git("update-ref", `refs/heads/${source.ref}`, revision);
  await git("read-tree", "-m", "-u", "HEAD");
}

// Rejects unless `folder` holds the published revision and nothing else.
export async function verifyPublishedOnly(
  folder: string,
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<void> {
  const read = async (...args: string[]) =>
    (
      await runGit([...isolatedConfiguration, ...args], {
        cwd: folder,
        signal,
        env: isolatedEnvironment,
        maxBuffer: objectListLimit,
      })
    ).stdout.trim();
  const expectOnly = (what: string, found: string, expected: string) => {
    if (found !== expected)
      throw new Error(`Its ${what} did not match the published revision.`);
  };
  expectOnly(
    "branch",
    await read("symbolic-ref", "HEAD"),
    `refs/heads/${source.ref}`,
  );
  expectOnly(
    "refs",
    await read("for-each-ref", "--format=%(objectname) %(refname)"),
    [
      `${revision} refs/heads/${source.ref}`,
      `${revision} refs/remotes/origin/${source.ref}`,
    ].join("\n"),
  );
  expectOnly(
    "files",
    await read("status", "--porcelain", "--untracked-files=all", "--ignored"),
    "",
  );
  expectOnly(
    "origin",
    await read(
      "config",
      "--local",
      "--includes",
      "--get-regexp",
      "^(remote|url|include|includeif|credential)\\.",
    ),
    `remote.origin.url ${githubGitOrigin(source.repository)}`,
  );
  const links = [
    "FETCH_HEAD",
    "hooks",
    "logs",
    "shallow",
    "objects/info/alternates",
    "objects/info/http-alternates",
  ].filter((entry) => existsSync(path.join(folder, ".git", entry)));
  expectOnly("links to other repositories", links.join(", "), "");
  // Every object the revision reaches is here, so an equal count leaves room
  // for no other object.
  const reachable = (
    await read("rev-list", "--objects", "--no-object-names", revision)
  ).split("\n").length;
  const counts = new Map(
    (await read("count-objects", "-v"))
      .split("\n")
      .map((line) => line.split(": ") as [string, string]),
  );
  const held = Number(counts.get("count")) + Number(counts.get("in-pack"));
  expectOnly("objects", String(held), String(reachable));
}
