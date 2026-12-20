// What a cloud host's start command meets: the host's process signals, a
// clone naming its disposable origin by a GitHub URL that Git rewrites to its
// path, and the input its launch supplied.
import { git } from "./publication-test-fixtures.mjs";
import { configureDeveloper } from "./workspace-publication-startup-test-fixtures.mjs";

const gitHubUrl = "https://x-access-token:s3cret@github.com/Example/Probe.git";
export const launch = "launch-7f3a";

// This process's environment with no host signal but `signals`.
export function environment(signals = {}) {
  const env = { ...process.env };
  for (const signal of [
    "CLAUDE_CODE_REMOTE",
    "CODEX_CAAS_SESSION_ID",
    "CODEX_ENVIRONMENT_ID",
  ])
    delete env[signal];
  return { ...env, ...signals };
}
export const hostedClaude = environment({ CLAUDE_CODE_REMOTE: "true" });

// The launch's input for `identity` and `workflow` at `revision`, as flags.
export const hostedInput = (facts) => [
  "--hosted-start",
  JSON.stringify({
    version: 1,
    repository: "example/probe",
    target: "main",
    launch,
    ...facts,
  }),
];

// Makes the trunk's integration checkout a hosted clone of its origin.
export async function asHostedClone({ integration: clone, origin }) {
  await configureDeveloper(clone);
  await git(clone, "remote", "set-url", "origin", gitHubUrl);
  await git(clone, "config", `url.${origin}.insteadOf`, gitHubUrl);
  return clone;
}

// Leaves `clone` tracking only `branch` of its origin, as Codex's host does.
export const trackOnly = (clone, branch) =>
  git(
    clone,
    "config",
    "remote.origin.fetch",
    `+refs/heads/${branch}:refs/remotes/origin/${branch}`,
  );

export const branchesOf = async (repository) =>
  (
    await git(
      repository,
      "for-each-ref",
      "--format=%(refname) %(objectname)",
      "refs/heads/",
    )
  ).stdout;

// Everything a refused start must leave as it was: origin's branches and the
// clone's branches and worktrees.
export const standing = async ({ trunk, clone }) => ({
  origin: await branchesOf(trunk.origin),
  clone: await branchesOf(clone),
  worktrees: (await git(clone, "worktree", "list", "--porcelain")).stdout,
});

export const launchOf = async (trunk, rev) =>
  (
    await git(
      trunk.origin,
      "log",
      "-1",
      "--format=%(trailers:key=Hosted-Launch,valueonly)",
      rev,
    )
  ).stdout.trim();
