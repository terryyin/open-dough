// A `--mode plan` start takes queued work in the mode its published plan
// decided, else Story Branch Mode, reports that concrete mode, and keeps the
// claim's recorded mode when it resumes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  identityA,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";
import {
  interruptFirstPush,
  lostPushResponse,
  remoteProfiles,
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

const planSelected = ["--mode", "plan"];

const trunkDecided = () =>
  queuedReadyRepository({
    files: {
      ".planning/slice-plans/A/PLAN.md":
        "# A plan\n\n## Current decisions\n\n- This plan uses Trunk Mode (`--trunk`).\n\n## Ordered slices\n\nExecute the selected startup story.\n",
    },
  }).please();

async function originHeads(trunk) {
  return (await git(trunk.integration, "ls-remote", "--heads", "origin")).stdout
    .trim()
    .split("\n")
    .map((line) => line.split("\t")[1]);
}

// The published execution profile's mode for identity A, and how many Takes
// publisher `name` published.
async function publishedTake(trunk, name) {
  await git(trunk.integration, "fetch", "origin");
  const modes = [];
  for (const path of await remoteProfiles(trunk.integration)) {
    const profile = JSON.parse(
      (await git(trunk.integration, "show", `origin/main:${path}`)).stdout,
    );
    if (profile.identity === identityA) modes.push(profile.mode);
  }
  const log = (
    await git(trunk.integration, "log", "--format=%B", "origin/main")
  ).stdout;
  const takes = log.match(
    new RegExp(`Claim-Publisher: publisher-${name}\\b`, "g"),
  );
  return { modes, takes: takes?.length ?? 0 };
}

test("a plan-selected start takes a trunk-decided plan in Trunk Mode and reports it, also for the existing claim", async (t) => {
  const trunk = await materializeRepository(trunkDecided());
  t.after(trunk.cleanup);
  const { receipt } = await startCliResult(trunk, "plan");
  assert.deepEqual(
    [receipt.status, receipt.mode],
    ["published", "trunk"],
    JSON.stringify(receipt),
  );
  assert.deepEqual(await originHeads(trunk), ["refs/heads/main"]);
  const again = await startCliResult(trunk, "plan");
  assert.deepEqual(
    [again.receipt.status, again.receipt.mode, again.receipt.publishedSha],
    ["existing", "trunk", receipt.publishedSha],
  );
  assert.deepEqual(await publishedTake(trunk, "plan"), {
    modes: ["trunk"],
    takes: 1,
  });
});

test("a plan-selected start of a plan deciding no mode takes Story Branch Mode with its remote branch", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const { receipt, workspace } = await startCliResult(trunk, "plan");
  assert.deepEqual(
    [receipt.status, receipt.mode],
    ["published", "story-branch"],
    JSON.stringify(receipt),
  );
  assert.deepEqual(await originHeads(trunk), [
    "refs/heads/exec/plan",
    "refs/heads/main",
  ]);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/exec/plan"),
    receipt.publishedSha,
  );
  assert.equal(
    (await git(workspace, "rev-parse", "HEAD")).stdout.trim(),
    receipt.publishedSha,
  );
  assert.deepEqual(await publishedTake(trunk, "plan"), {
    modes: ["story-branch"],
    takes: 1,
  });
});

test("an interrupted plan-selected Trunk Mode Take resumes its claim and workspace in Trunk Mode", async (t) => {
  const trunk = await materializeRepository(trunkDecided());
  t.after(trunk.cleanup);
  await interruptFirstPush(trunk);
  const interrupted = await startProcess(trunk, "a", identityA, planSelected)
    .result;
  assert.equal(interrupted.receipt.status, "unpublished");
  const { recovery } = interrupted.receipt;
  const resumed = await startProcess(trunk, "a", identityA, [
    ...planSelected,
    ...resumeArgs(recovery),
  ]).result;
  assert.deepEqual(
    [resumed.receipt.ok, resumed.receipt.mode, resumed.receipt.created],
    [true, "trunk", false],
    JSON.stringify(resumed),
  );
  assert.equal(resumed.workspace, interrupted.workspace);
  assert.equal(resumed.receipt.publishedSha, recovery.candidateSha);
  assert.deepEqual(await originHeads(trunk), ["refs/heads/main"]);
  assert.deepEqual(await publishedTake(trunk, "a"), {
    modes: ["trunk"],
    takes: 1,
  });
});

test("a lost accepted plan-selected Trunk Mode result resumes the same claim in Trunk Mode", async (t) => {
  const trunk = await materializeRepository(trunkDecided());
  t.after(trunk.cleanup);
  const first = await startProcess(
    trunk,
    "a",
    identityA,
    planSelected,
    lostPushResponse(trunk),
  ).result;
  assert.deepEqual(
    [first.receipt.status, first.receipt.mode],
    ["resumed", "trunk"],
    JSON.stringify(first),
  );
  const resumed = await startProcess(trunk, "a", identityA, [
    ...planSelected,
    ...resumeArgs(first.receipt),
  ]).result;
  assert.deepEqual(
    [
      resumed.receipt.status,
      resumed.receipt.mode,
      resumed.receipt.publishedSha,
    ],
    ["resumed", "trunk", first.receipt.publishedSha],
    JSON.stringify(resumed),
  );
  assert.deepEqual(await originHeads(trunk), ["refs/heads/main"]);
  assert.deepEqual(await publishedTake(trunk, "a"), {
    modes: ["trunk"],
    takes: 1,
  });
});
