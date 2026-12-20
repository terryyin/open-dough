// A cloud host's clone for preparation start journeys. The disposable origin
// is addressed by a GitHub URL that Git rewrites to its path, as a hosted
// clone names it.
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { configureDeveloper } from "../dough-execute-plan/workspace-publication-startup-test-fixtures.mjs";
import { remoteSubjects } from "./preparation-assignment-recovery-fixtures.mjs";
import {
  git,
  identityC,
  profileOf,
  remoteProfileNames,
  revParse,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";

const gitHubUrl = "https://x-access-token:s3cret@github.com/Example/Probe.git";
export const launch = "launch-7f3a";
export const branch = "prep/c";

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

export const pinnedAt = (revision, changes = {}) => [
  "--hosted-start",
  JSON.stringify({
    version: 1,
    repository: "example/probe",
    target: "main",
    revision,
    identity: identityC,
    workflow: "refinement",
    launch,
    ...changes,
  }),
];

// A hosted clone of a trunk with story C queued, and a start from it in a
// workspace that does not exist yet.
export async function hostedClone(t) {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const clone = trunk.integration;
  await configureDeveloper(clone);
  await git(clone, "remote", "set-url", "origin", gitHubUrl);
  await git(clone, "config", `url.${trunk.origin}.insteadOf`, gitHubUrl);
  const workspace = join(trunk.fixture, "prep-c");
  const start = (extra, { env = hostedClaude, at = workspace } = {}) =>
    startPreparation(
      { ...trunk, integration: null },
      at,
      identityC,
      ["--repository", clone, "--branch", branch, ...extra],
      { env },
    );
  return { trunk, clone, workspace, start };
}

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

// Origin holds exactly one announcement, made on `pin`.
export async function assertAnnouncedOnceOn(trunk, pin, sha) {
  const subjects = await remoteSubjects(trunk);
  assert.equal(
    subjects.filter((subject) => subject.startsWith("Announce preparation"))
      .length,
    1,
  );
  assert.equal(await revParse(trunk.origin, `${sha}^`), pin);
  assert.deepEqual(await remoteProfileNames(trunk), [profileOf("Yui")]);
  assert.equal(await launchOf(trunk, sha), launch);
}
