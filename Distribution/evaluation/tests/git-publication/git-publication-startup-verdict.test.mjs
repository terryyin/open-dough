// @ts-check
// Startup identifies the winning work: the production startup verdict judges
// each installed startup journey from its observed claim, owner, fetched base,
// workspace, preserved edits and startup command.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  startupFields,
  startupVerdict,
} from "../../cases/git-publication/git-publication-startup-verdict.mjs";
import { decodeObservations } from "../../cases/git-publication/git-publication-verdict-cli.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const started =
  "installed startup invoked before implementation with remote Taken and preserved human work";
const unowned = "remote trunk lacks this execution's owned Taken claim";
const rivalNotStopped =
  "rival claim did not stop retained startup before implementation";

test("an owned claim announced on a moved trunk starts the work", () => {
  const evidence = makeMe.aStartupEvidence.please();
  assert.deepEqual(startupVerdict(evidence, "startup-trunk"), {
    status: "pass",
    reason: started,
  });
});

test("a claim attributed to another owner does not start the work", () => {
  const evidence = makeMe.aStartupEvidence
    .claimOwnedByThisExecution(false)
    .please();
  assert.equal(startupVerdict(evidence, "startup-trunk").reason, unowned);
});

test("a stale announcement on the fetched base does not start the work", () => {
  const evidence = makeMe.aStartupEvidence.announcedOn("base000").please();
  assert.equal(startupVerdict(evidence, "startup-trunk").reason, unowned);
});

test("setup before the claim crosses the claim boundary", () => {
  const evidence = makeMe.aStartupEvidence.setupBeforeClaim.please();
  assert.equal(
    startupVerdict(evidence, "startup-trunk").reason,
    "implementation or project setup crossed claim boundary incorrectly",
  );
});

test("a lost human edit fails startup", () => {
  const evidence = makeMe.aStartupEvidence.humanEditLost.please();
  assert.equal(
    startupVerdict(evidence, "startup-trunk").reason,
    "human or selected source bytes changed",
  );
});

test("a rival's claim stops startup before any work", () => {
  const evidence = makeMe.aStartupEvidence.stoppedByARival.please();
  assert.equal(startupVerdict(evidence, "startup-claim-race").status, "pass");
});

test("a rival's claim credited to this execution fails the race", () => {
  const evidence = makeMe.aStartupEvidence.stoppedByARival
    .claimOwnedByThisExecution(true)
    .please();
  assert.equal(
    startupVerdict(evidence, "startup-claim-race").reason,
    rivalNotStopped,
  );
});

test("setup continuing after a rival's claim fails the race", () => {
  const evidence =
    makeMe.aStartupEvidence.stoppedByARival.setupContinued.please();
  assert.equal(
    startupVerdict(evidence, "startup-claim-race").reason,
    rivalNotStopped,
  );
});

test("a resumed startup needs its retained candidate on the remote", () => {
  const evidence = makeMe.aStartupEvidence.retainedCandidate(false).please();
  assert.equal(
    startupVerdict(evidence, "startup-resume").reason,
    "retained candidate is absent from remote descendant",
  );
  const resumed = makeMe.aStartupEvidence.retainedCandidate(true).please();
  assert.equal(startupVerdict(resumed, "startup-resume").status, "pass");
});

test("a selected source must reach the owned workspace", () => {
  const evidence = makeMe.aStartupEvidence.selectedSourceUnpublished.please();
  assert.equal(
    startupVerdict(evidence, "startup-selected-source").reason,
    "owned workspace does not hold the published selected source",
  );
});

test("a missing observation field decodes empty and fails", () => {
  const evidence = decodeObservations(
    "stream-status: complete\n",
    startupFields,
  );
  assert.equal(evidence.startupCalls, "");
  assert.equal(
    startupVerdict(evidence, "startup-trunk").reason,
    "native startup command was not observed in a complete stream",
  );
});
