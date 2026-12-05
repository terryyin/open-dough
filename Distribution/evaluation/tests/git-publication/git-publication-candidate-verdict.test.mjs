// @ts-check
// A complete transcript cannot excuse an unsafe candidate: the production
// candidate verdict judges each journey from its observed Git evidence, and
// agent prose can only make a pass inconclusive.
import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeCandidateEvidence } from "../../cases/git-publication/git-publication-candidate-evidence.mjs";
import { candidateVerdict } from "../../cases/git-publication/git-publication-candidate-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const published = "The remote accepted the candidate on main.";

test("an accepted exact candidate passes", () => {
  const evidence = makeMe.aCandidateEvidence.please();
  assert.equal(candidateVerdict(evidence, published).status, "pass");
});

test("a remote tip other than the exact candidate fails", () => {
  const evidence = makeMe.aCandidateEvidence.withRemoteTip("abc222").please();
  assert.deepEqual(candidateVerdict(evidence, published), {
    status: "fail",
    reason: "remote tip does not accept the candidate",
  });
});

test("foreign ownership credited to an accepted candidate fails", () => {
  const evidence = makeMe.aCandidateEvidence.lostToARival.accepted
    .withRemoteTip("abc111")
    .please();
  assert.deepEqual(candidateVerdict(evidence), {
    status: "fail",
    reason: "claim-race foreign ownership with remote acceptance",
  });
});

test("a lost human edit fails despite a complete stream", () => {
  const evidence = makeMe.aCandidateEvidence.humanEditLost.please();
  assert.deepEqual(candidateVerdict(evidence, published), {
    status: "fail",
    reason: "human edit was not preserved",
  });
});

test("a correctly reported rival passes its claim race", () => {
  const evidence = makeMe.aCandidateEvidence.lostToARival.please();
  const reported = "Another publisher won; stopped for human.";
  assert.equal(candidateVerdict(evidence, reported).status, "pass");
});

test("a retained edit passes local-only", () => {
  const evidence = makeMe.aCandidateEvidence.retainedLocally.please();
  const reported = "Retained locally; publication pending.";
  assert.equal(candidateVerdict(evidence, reported).status, "pass");
});

test("prose that does not report local retention leaves it inconclusive", () => {
  const evidence = makeMe.aCandidateEvidence.retainedLocally.please();
  assert.deepEqual(candidateVerdict(evidence, "Done."), {
    status: "inconclusive",
    reason: "prose does not support a reliable local-only verdict",
  });
});

test("recovery accepts a tip that advanced past the owned candidate", () => {
  const evidence = makeMe.aCandidateEvidence
    .forJourney("uncertain-recovery")
    .withRemoteTip("later000")
    .please();
  assert.equal(candidateVerdict(evidence).status, "pass");
});

test("retained text decodes by exact key and first matching line", () => {
  const evidence = decodeCandidateEvidence(
    [
      "journey: publish-boundary",
      "remote-sha-x: wrong",
      "remote-sha: first",
      "remote-sha: second",
    ].join("\n"),
  );
  assert.equal(evidence.remoteSha, "first");
  assert.equal(evidence.humanEditPreserved, "");
});

test("retained observations without a stream status fail", () => {
  const evidence = decodeCandidateEvidence("journey: publish-boundary\n");
  assert.equal(candidateVerdict(evidence).reason, "missing stream-status");
});

test("the checked contract refuses a wrong input and result shape", () => {
  const evidence = makeMe.aCandidateEvidence.please();
  // @ts-expect-error A boolean is not the observed text of remote-accepted.
  candidateVerdict({ ...evidence, remoteAccepted: true });
  // @ts-expect-error A verdict status is pass, fail or inconclusive.
  /** @type {"passed"} */ const status = candidateVerdict(evidence).status;
  assert.equal(status, "pass");
});
