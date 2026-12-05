// The deployed fresh command owns preparation, commit, publication and observer
// ordering; a successful outer output consumer cannot grant those dependencies.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { git, lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { localFixture } from "./execution-increment-fresh-test-fixtures.mjs";

const storyTarget = "refs/heads/exec/story";
const trunkTarget = "refs/heads/main";
const publishArgs = (f, target = storyTarget) => [
  "--previously-published-base",
  f.trunkSha,
  "--target-ref",
  target,
  "--repo",
  "owner/project",
  "--host",
  "cursor",
  "--session-json",
  JSON.stringify(f.session),
];

// A filtered publish attempt whose inner command failed at `operation`: no
// older HEAD was delivered and no observation was established.
async function assertNothingDelivered(f, failed, trace, operation) {
  assert.equal(failed.code, 0, "cat masks the inner failure");
  assert.equal(failed.result.operation, operation);
  assert.equal(failed.result.commit, null);
  assert.doesNotMatch(
    readFileSync(trace, "utf8"),
    /built-in: git (fetch|push)/,
  );
  assert.notEqual(f.before, f.trunkSha, "an older deliverable HEAD exists");
  assert.equal(existsSync(join(f.fixture, "calls.jsonl")), false);
}

const filteredPublish = (f, trace) => ({
  authority: "publish",
  args: publishArgs(f),
  filtered: true,
  env: { ...f.env, GIT_TRACE: trace },
});

test("filtered preparation failure cannot deliver the older HEAD or establish observation", async (t) => {
  const f = await localFixture(t);
  const trace = join(f.fixture, "git-trace.log");
  const failed = await f.fresh(
    makeMe.aFreshPreparation.running("formatting", "process.exit(7);").please(),
    filteredPublish(f, trace),
  );
  await assertNothingDelivered(f, failed, trace, "formatting");
  assert.match(failed.result.recovery, /Do not deliver an older HEAD/);
  await f.withheld();
});

test("filtered commit failure cannot deliver the older HEAD or establish observation", async (t) => {
  const f = await localFixture(t);
  writeFileSync(f.hook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  const trace = join(f.fixture, "git-trace.log");
  const failed = await f.fresh(undefined, filteredPublish(f, trace));
  await assertNothingDelivered(f, failed, trace, "commit");
  await f.withheld();
});

for (const [mode, target] of [
  ["story-branch", storyTarget],
  ["trunk", trunkTarget],
]) {
  test(`${mode} fresh publication carries its exact successful commit to the authorized ${target}`, async (t) => {
    const f = await localFixture(t);
    writeFileSync(join(f.workspace, "human.txt"), "unrelated human bytes\n");
    const result = await f.fresh(undefined, {
      mode,
      authority: "publish",
      args: publishArgs(f, target),
    });
    const d = result.result;
    assert.equal(result.code, 0, JSON.stringify(d));
    assert.equal(d.publication, "accepted");
    assert.equal(d.commit.sha, await revParse(f.workspace, "HEAD"));
    assert.equal(d.receipt.sha, d.commit.sha);
    assert.equal(await lsRemoteSha(f.origin, target), d.commit.sha);
    assert.equal(
      await lsRemoteSha(
        f.origin,
        target === trunkTarget ? storyTarget : trunkTarget,
      ),
      target === trunkTarget ? "" : f.trunkSha,
    );
    assert.equal(d.observation.state, "attached");
    assert.deepEqual(
      readRevisionCoverage(d.observation.directory).map(({ sha }) => sha),
      [d.commit.sha],
    );
    assert.equal(d.recovery.candidateSha, d.commit.sha);
    assert.equal(d.recovery.suffixBase, f.trunkSha);
    assert.equal(d.recovery.workspace, f.workspace);
    assert.equal(
      readFileSync(join(f.workspace, "human.txt"), "utf8"),
      "unrelated human bytes\n",
    );
    assert.equal(
      (await git(f.workspace, "symbolic-ref", "--short", "HEAD")).stdout.trim(),
      "exec/story",
    );
    assert.equal(readFileSync(f.hookLog, "utf8"), "commit\n");
  });
}
