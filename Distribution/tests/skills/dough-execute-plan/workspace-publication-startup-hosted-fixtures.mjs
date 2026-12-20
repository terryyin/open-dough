// Execution starts from a cloud host's clone of a trunk with story A queued
// and Ready, and what an independent clone of origin then finds.
import assert from "node:assert/strict";
import { join } from "node:path";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  asHostedClone,
  hostedClaude,
  hostedInput,
  launch,
  launchOf,
} from "./hosted-start-test-fixtures.mjs";
import {
  exec,
  git,
  remoteHeads,
  revParse,
} from "./publication-test-fixtures.mjs";
import {
  identityA,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";

export const branch = "exec/cloud";

export const pinnedAt = (revision, changes = {}) =>
  hostedInput({
    revision,
    identity: identityA,
    workflow: "execution",
    ...changes,
  });

// A trunk whose plan for story A holds `decisions` as its Current decisions.
export const planDeciding = (decisions) =>
  queuedReadyRepository({
    files: {
      ".planning/slice-plans/A/PLAN.md": `# A plan\n\n## Current decisions\n\n${decisions}\n\n## Ordered slices\n\nExecute the selected startup story.\n`,
    },
  }).please();

// A hosted clone, its trunk's tip `pin`, and a start from it in a workspace
// that does not exist yet.
export async function hostedClone(
  t,
  repository = queuedReadyRepository().please(),
) {
  const trunk = await materializeRepository(repository);
  t.after(trunk.cleanup);
  const clone = await asHostedClone(trunk);
  const workspace = join(trunk.fixture, "start-cloud");
  const start = (
    extra,
    { mode = "plan", env = hostedClaude, at = workspace, on = branch } = {},
  ) =>
    startCliResult(trunk, mode, ["--repository", clone, ...extra], {
      name: "cloud",
      integration: null,
      workspace: at,
      branch: on,
      env,
    });
  return { trunk, clone, workspace, start, pin: trunk.trunkSha };
}

// A fresh clone of origin holds exactly one Take of story A, `sha`, made on
// `pin` for the launch, in Story Branch Mode with its branch at the Take.
export async function assertTakenOnceOn(trunk, pin, sha) {
  const observer = (
    await exec("mktemp", ["-d", join(trunk.fixture, "observer-XXXXXX")])
  ).stdout.trim();
  await exec("git", ["clone", "--quiet", trunk.origin, observer]);
  const log = (await git(observer, "log", "--format=%B", "origin/main")).stdout;
  assert.equal(log.match(/^Claim-Identity: /gm)?.length, 1);
  assert.equal(await revParse(observer, `${sha}^`), pin);
  await git(observer, "merge-base", "--is-ancestor", sha, "origin/main");
  assert.equal(await launchOf(trunk, sha), launch);
  const profiles = (
    await git(observer, "ls-tree", "--name-only", sha, ".planning/agents/")
  ).stdout
    .trim()
    .split("\n");
  assert.equal(profiles.length, 1);
  const {
    identity,
    mode,
    branch: recorded,
  } = JSON.parse((await git(observer, "show", `${sha}:${profiles[0]}`)).stdout);
  assert.deepEqual(
    { identity, mode, recorded },
    { identity: identityA, mode: "story-branch", recorded: branch },
  );
  assert.equal(await revParse(observer, `origin/${branch}`), sha);
  const heads = (await remoteHeads(trunk.origin)).split("\n");
  assert.deepEqual(
    heads.map((line) => line.split("\t")[1]),
    [`refs/heads/${branch}`, "refs/heads/main"],
  );
}
