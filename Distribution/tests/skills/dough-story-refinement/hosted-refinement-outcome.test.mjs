import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { publishHostedOutcome } from "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs";
import {
  hostedOutcomeRef,
  hostedOutcomeReceiptPath,
} from "../../../src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { refinementSessionWorkflow } from "../../../src/skills/dough-execute-plan/scripts/session-record.mjs";
import {
  identityC,
  linkC,
  lsRemoteSha,
  planC,
  planStoryC,
  recorder,
  refineStoryC,
  releasePreparation,
  remoteFile,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";
import { closeOrRetainWorkspace } from "./dough-land-test-fixtures.mjs";
import {
  closedAt,
  landSession,
  queuedStoryC,
  targetRef,
} from "./preparation-session-record-test-fixtures.mjs";

test("a hosted preparation reports its finished result from the surviving checkout after its accepted release", async (t) => {
  const trunk = await queuedStoryC(t);
  const workspace = join(trunk.fixture, "hosted-preparation");
  const branch = "codex/refine-c";
  const receipt = makeMe.aHostedOutcomeReceipt
    .with({
      version: 1,
      project: "terryyin/open-dough-cloud-probe",
      story: identityC,
      workflow: "refinement",
      launch: "5a1e0c3d-2b4f-4a6e-8c7d-9e0f1a2b3c4d",
      outcome: "succeeded",
      observedAt: closedAt.toISOString(),
    })
    .please();

  const { receipt: announced } = await startPreparation(
    trunk,
    workspace,
    identityC,
    ["--branch", branch, "--host", "codex"],
  );
  assert.equal(announced.status, "announced", JSON.stringify(announced));
  assert.ok(await remoteFile(trunk, "main", announced.profile));
  assert.equal(await lsRemoteSha(trunk.origin, hostedOutcomeRef), "");

  refineStoryC(workspace);
  planStoryC(workspace);
  await recorder(
    workspace,
    "record-state",
    "--identity",
    identityC,
    "--link",
    linkC,
    "--refinement",
    "refined",
    "--approach",
    "planned",
    "--plan",
    "../slice-plans/C/PLAN.md",
  );
  const { receipt: staged } = await releasePreparation(workspace, identityC);
  assert.equal(staged.status, "release-staged", JSON.stringify(staged));
  const landed = await landSession(
    t,
    { workspace, branch },
    {
      message: "Land C's preparation and release",
      session: { workflow: refinementSessionWorkflow },
    },
  );
  assert.equal(landed.work.ok, true, JSON.stringify(landed));
  assert.equal(landed.record.status, "published", JSON.stringify(landed));
  const prepared = await lsRemoteSha(trunk.origin, targetRef);
  assert.match(await remoteFile(trunk, prepared, planC), /Story C plan/);
  assert.equal(await remoteFile(trunk, prepared, announced.profile), null);
  assert.equal(await lsRemoteSha(trunk.origin, hostedOutcomeRef), "");

  const retired = await closeOrRetainWorkspace({
    preparation: workspace,
    preparationBranch: branch,
    confirmedDisposition: true,
    identity: identityC,
    createdForWork: true,
    repository: trunk.integration,
  });
  assert.equal(retired.removed, true, JSON.stringify(retired));
  assert.equal(await lsRemoteSha(trunk.origin, hostedOutcomeRef), "");

  const reported = await publishHostedOutcome({
    workspace: trunk.integration,
    receipt,
  });
  assert.equal(reported.status, "published");
  const tip = await lsRemoteSha(trunk.origin, hostedOutcomeRef);
  assert.equal(tip, reported.revision);
  assert.deepEqual(
    JSON.parse(
      await remoteFile(trunk, tip, hostedOutcomeReceiptPath(receipt.launch)),
    ),
    receipt,
  );
  assert.equal(await lsRemoteSha(trunk.origin, targetRef), prepared);
});
