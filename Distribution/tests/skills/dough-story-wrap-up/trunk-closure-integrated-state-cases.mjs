// Trunk Mode `finish` under a declared integrated-state policy, through the
// installed runnable custom provider: its attempts come from actually executed
// counted commands. Another writer's later snapshot C, published after the
// final closure was accepted, is unknown to this checkout; the observer
// fetches only C's objects, changing no ref, and the one `finish`, which
// rebased its closure past another writer's green R, completes the accepted
// rebased closure from C and retires. An unread failure retaining shutdown is
// proven in `trunk-closure-completion-gate.test.mjs`.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import {
  git,
  lsRemoteSha,
} from "../dough-execute-plan/publication-test-fixtures.mjs";
import {
  awaitSignalWhileRunning,
  settledProbe,
} from "../dough-execute-plan/process-lifetime-test-fixtures.mjs";
import { readRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  customPolicy,
  customProvider,
} from "../dough-execute-plan/ci-integrated-state-custom-test-fixtures.mjs";
import {
  branchSha,
  commitFinalClosure,
  createTrunkClosureFixture,
  deliverBeforeCleanupThroughCli,
  finishThroughCli,
} from "./trunk-closure-test-fixtures.mjs";

const main = "refs/heads/main";
const registered = (directory, sha) =>
  readRevisionCoverage(directory).some((revision) => revision.sha === sha);
const refs = async (fixture) =>
  (await git(fixture.integration, "for-each-ref")).stdout;

test("Trunk finish, with another writer's C unknown to this checkout and no external fetch, rebased past another writer's green R, completes the accepted rebased closure from C, and retires", async (t) => {
  const fixture = await createTrunkClosureFixture(t);
  const provider = (await customProvider()(t, fixture, customPolicy)).members;
  const before = await deliverBeforeCleanupThroughCli(fixture);
  const beforeCleanup = before.receipt.sha;
  const directory = before.observation.directory;
  const final = await commitFinalClosure(fixture);
  const r = await provider.validateFromAnotherWriter("r.txt");
  const finishing = finishThroughCli(fixture, {
    beforeCleanup,
    final,
    extra: ["--created-for-work"],
  });
  let accepted;
  await awaitSignalWhileRunning(
    async () => {
      accepted = await lsRemoteSha(fixture.origin, main);
      return accepted !== r.sha && registered(directory, accepted);
    },
    settledProbe(finishing),
    () => "finish ended before registering the final closure",
  );
  assert.notEqual(accepted, final, "the rebased closure is new");
  const c = await provider.publishFromAnotherWriter("c.txt");
  const before_ = await refs(fixture);
  await assert.rejects(
    git(fixture.execution, "cat-file", "-e", c.sha),
    "this checkout lacks C",
  );
  const cAttempt = await c.validate();

  const { result, code, stderr } = await finishing;
  assert.equal(code, 0, stderr);
  assert.equal(result.acceptedSha, accepted);
  assert.equal(result.pushCount, 1);
  assert.equal(result.observation.directory, directory);
  const { completion } = result;
  assert.equal(completion.requestedSha, accepted);
  assert.equal(completion.verdict, "success");
  const evidence = completion.effectiveEvidence;
  assert.equal(evidence.source, "integrated_state");
  assert.equal(evidence.accepted.sha, accepted);
  assert.deepEqual(evidence.validated, {
    sha: c.sha,
    branch: "main",
    runId: cAttempt.runId,
    attempt: cAttempt.attemptId,
    url: cAttempt.url,
    ...customPolicy,
  });
  assert.deepEqual(evidence.ancestry, {
    ancestor: accepted,
    descendant: c.sha,
    basis: "git merge-base --is-ancestor",
  });
  // The observer's fetch wrote no ref. Retirement removes the branch, and its
  // own containment fetch moves remote-tracking refs; local branches are
  // otherwise unchanged.
  const branchLine = (
    await git(fixture.integration, "for-each-ref", "refs/heads/exec/story")
  ).stdout;
  const branches = (listing) =>
    listing
      .split("\n")
      .filter(
        (line) =>
          line.includes("\trefs/heads/") &&
          !line.endsWith("\trefs/heads/exec/story"),
      );
  assert.equal(branchLine, "");
  assert.deepEqual(branches(await refs(fixture)), branches(before_));
  assert.equal(result.step, "done");
  assert.equal(completion.shutdown.status, "confirmed");
  assert.deepEqual(
    [result.cleanup.worktree, result.cleanup.branch],
    ["removed", "removed"],
  );
  assert.equal(existsSync(fixture.execution), false);
  assert.equal(await branchSha(fixture), "");
  assert.deepEqual(
    [final, accepted, c.sha].map((sha) => provider.provider.count(sha)),
    [0, 0, 1],
  );
});
