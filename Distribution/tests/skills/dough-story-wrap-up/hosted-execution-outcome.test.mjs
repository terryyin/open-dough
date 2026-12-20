import assert from "node:assert/strict";
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import { recordAcceptedIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-session-evidence.mjs";
import { publishHistoryPreservingCandidate } from "../../../src/skills/dough-execute-plan/scripts/history-preserving-publication.mjs";
import { publishHostedOutcome } from "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs";
import {
  hostedOutcomeReceiptPath,
  hostedOutcomeRef,
} from "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import {
  parseBacklog,
  takenHeading,
} from "../../../src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";
import { doneRecordPath } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";
import { defaultBacklogPath } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-store.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  queuedReadyRepository,
  storyA,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { ignoreInstalledSkills } from "../dough-execute-plan/ci-installed-checkouts-test-fixtures.mjs";
import { deploySkill } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import { startProcess } from "../dough-execute-plan/workspace-publication-startup-test-fixtures.mjs";
import { runRetirementCommand } from "../dough-story-refinement/dough-land-test-fixtures.mjs";
import {
  recorder,
  remoteFile,
} from "../dough-story-refinement/preparation-assignment-test-fixtures.mjs";
import {
  advanceOriginFromAnotherWriter,
  commitFile,
  git,
  lsRemoteSha,
  runScript,
  trunkTarget,
} from "./closure-git-fixtures.mjs";

const branch = "exec/b";
const storyTarget = `refs/heads/${branch}`;
const doneRecord = `.planning/${doneRecordPath(storyA.identity)}`;
const wrapUpSource = fileURLToPath(
  new URL("../../../src/skills/dough-story-wrap-up/", import.meta.url),
);

const outcomeRef = (trunk) => lsRemoteSha(trunk.origin, hostedOutcomeRef);

async function assertTaken(trunk, taken) {
  assert.equal(await lsRemoteSha(trunk.origin, trunkTarget), taken);
  const backlog = parseBacklog(
    await remoteFile(trunk, taken, defaultBacklogPath),
  );
  assert.equal(
    backlog.entries.find((entry) => entry.identity === storyA.identity)?.list,
    takenHeading,
  );
  assert.equal(await remoteFile(trunk, taken, doneRecord), null);
}

async function publishBranch(workspace, base) {
  const result = await publishExecutionIncrement({
    workspace,
    branch,
    previouslyPublishedBase: base,
    targetRef: storyTarget,
  });
  assert.equal(result.ok, true, JSON.stringify(result));
  const { sha } = result.receipt;
  recordAcceptedIncrement(workspace, {
    base,
    candidate: sha,
    story: storyA.identity,
  });
  return sha;
}

async function startWithProgress(t) {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const { code, receipt, workspace, stderr } = await startProcess(
    trunk,
    "b",
    storyA.identity,
    ["--host", "codex"],
  ).result;
  assert.equal(code, 0, stderr);
  const taken = receipt.publishedSha;
  await assertTaken(trunk, taken);
  assert.equal(await outcomeRef(trunk), "");
  await commitFile(workspace, "progress.txt", "progress\n", "Record progress");
  const progress = await publishBranch(workspace, taken);
  assert.equal(await lsRemoteSha(trunk.origin, storyTarget), progress);
  await assertTaken(trunk, taken);
  assert.equal(await outcomeRef(trunk), "");
  return { trunk, workspace, taken, progress };
}

async function reportOutcome(trunk, workspace, launch, outcome) {
  const receipt = makeMe.aHostedOutcomeReceipt
    .with({
      version: 1,
      project: "owner/project",
      story: storyA.identity,
      workflow: "execution",
      launch,
      outcome,
      observedAt: "2026-12-20T09:50:05.000Z",
    })
    .please();
  const published = await publishHostedOutcome({ workspace, receipt });
  assert.equal(published.status, "published");
  const tip = await outcomeRef(trunk);
  assert.equal(tip, published.revision);
  assert.deepEqual(
    JSON.parse(await remoteFile(trunk, tip, hostedOutcomeReceiptPath(launch))),
    receipt,
  );
}

test("a hosted Story Branch execution reports success after its integrated closure and retirement", async (t) => {
  const { trunk, workspace, taken, progress } = await startWithProgress(t);
  await ignoreInstalledSkills(workspace);
  deploySkill(workspace);
  const wrapUp = join(workspace, ".agents/skills/dough-story-wrap-up");
  cpSync(wrapUpSource, wrapUp, { recursive: true });
  await recorder(workspace, "complete", "--identity", storyA.identity);
  await git(workspace, "add", "-A");
  await git(workspace, "commit", "-m", "Record final story closure");
  const closure = await publishBranch(workspace, progress);
  assert.ok(await remoteFile(trunk, storyTarget, doneRecord));
  await assertTaken(trunk, taken);
  assert.equal(await outcomeRef(trunk), "");

  await advanceOriginFromAnotherWriter(trunk.origin, { file: "sibling.txt" });
  const integrated = await publishHistoryPreservingCandidate({
    ownedWorkspace: workspace,
    ...makeMe.aPublishedIntegration
      .with({ publishedTip: closure, branch })
      .please(),
    supplierIdentity: storyA.identity,
  });
  assert.equal(
    integrated.classification,
    "published",
    JSON.stringify(integrated),
  );
  assert.equal(
    await lsRemoteSha(trunk.origin, trunkTarget),
    integrated.acceptedSha,
  );
  assert.equal(await outcomeRef(trunk), "");
  const recorded = await runScript(
    join(wrapUp, "scripts/story-branch-session-record.mjs"),
    "record",
    "--workspace",
    workspace,
    "--published-tip",
    closure,
    "--integrated-sha",
    integrated.acceptedSha,
    "--branch",
    branch,
    "--target-ref",
    integrated.receipt.target,
  );
  assert.equal(recorded.code, 0, recorded.stderr);
  const { record } = JSON.parse(recorded.stdout.trim().split("\n").at(-1));
  const retired = await runRetirementCommand({
    repository: trunk.integration,
    worktree: workspace,
    branch,
    identity: storyA.identity,
    createdForWork: true,
    remoteBranch: branch,
    contained: [integrated.acceptedSha, record.sha],
  });
  assert.equal(retired.code, 0, JSON.stringify(retired.result));
  assert.equal(retired.result.remoteBranch, "removed");
  assert.equal(existsSync(workspace), false);
  assert.equal(await outcomeRef(trunk), "");

  await reportOutcome(
    trunk,
    trunk.integration,
    "00000000-0000-4000-8000-000000000101",
    "succeeded",
  );
  assert.equal(await lsRemoteSha(trunk.origin, trunkTarget), record.sha);
  assert.deepEqual(
    await remoteFile(trunk, record.sha, doneRecord),
    await remoteFile(trunk, closure, doneRecord),
  );
  const backlog = parseBacklog(
    await remoteFile(trunk, record.sha, defaultBacklogPath),
  );
  assert.equal(
    backlog.entries.some((entry) => entry.identity === storyA.identity),
    false,
  );
});

test("an explicitly failed hosted Story Branch execution reports failure while origin remains Taken", async (t) => {
  const { trunk, workspace, taken, progress } = await startWithProgress(t);
  await reportOutcome(
    trunk,
    workspace,
    "00000000-0000-4000-8000-000000000102",
    "failed",
  );
  await assertTaken(trunk, taken);
  assert.equal(await lsRemoteSha(trunk.origin, storyTarget), progress);
});
