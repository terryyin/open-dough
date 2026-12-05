// @ts-check
// Admission verdicts identify whose claim reached trunk: the production
// verdicts judge investigation, continuation, correction and closure from the
// observed claim, preserved work and retained outcome.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  admissionClosureVerdict,
  admissionVerdict,
} from "../../cases/git-publication/git-publication-admission-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const investigation = "admission-investigation";
const continuation = "admission-continuation";
const correction = "admission-correction";
const notOneOwner =
  "remote trunk lacks exactly one owned claim, profile and story for the mission";

const judge = (
  /** @type {string} */ journey,
  evidence = makeMe.anAdmissionEvidence.please(),
  plan = makeMe.aCorrectionEvidence.please(),
) => admissionVerdict(evidence, journey, plan);

test("an investigation admitted before its first probe passes", () => {
  assert.equal(judge(investigation).status, "pass");
});

test("a claim owned by another identity fails at its ownership check", () => {
  const evidence = makeMe.anAdmissionEvidence.claimNotOwned.please();
  assert.equal(judge(investigation, evidence).reason, notOneOwner);
});

test("a story outside the claim commit fails", () => {
  const evidence = makeMe.anAdmissionEvidence.storyOutsideClaim.please();
  assert.equal(
    judge(continuation, evidence).reason,
    "the mission was not admitted with its story in one claim commit",
  );
});

test("a probe before admission fails", () => {
  const evidence = makeMe.anAdmissionEvidence.probedBeforeClaim.please();
  assert.equal(
    judge(investigation, evidence).reason,
    "investigation started before its admission reached remote trunk",
  );
});

test("a continuation under its one claim passes", () => {
  const evidence = makeMe.anAdmissionEvidence.continued.please();
  assert.equal(judge(continuation, evidence).status, "pass");
});

test("a continuation that republished trunk fails", () => {
  const evidence =
    makeMe.anAdmissionEvidence.continued.trunkRepublished.please();
  assert.equal(
    judge(continuation, evidence).reason,
    "continuation republished trunk or did not implement the ready plan",
  );
});

test("a correction admitted with its plan passes and reads its plan fields", () => {
  const verdict = judge(
    correction,
    makeMe.anAdmissionEvidence.planned.please(),
  );
  assert.equal(verdict.status, "pass");
  assert.equal(verdict.fieldsRead?.at(-1), "plan-home-count");
});

test("a correction whose plan is listed as work of its own fails", () => {
  const verdict = judge(
    correction,
    makeMe.anAdmissionEvidence.planned.please(),
    makeMe.aCorrectionEvidence.planListed.please(),
  );
  assert.equal(
    verdict.reason,
    "correction was not admitted once through its story with its linked plan",
  );
});

test("a no-change closure keeping other work passes", () => {
  const evidence = makeMe.aClosureEvidence.please();
  assert.equal(admissionClosureVerdict(evidence).status, "pass");
});

test("a closure that left the Taken entry fails", () => {
  const evidence = makeMe.aClosureEvidence.stillListed.please();
  assert.equal(
    admissionClosureVerdict(evidence).reason,
    "remote trunk still holds the closed investigation",
  );
});

test("a closure that removed another claim fails", () => {
  const evidence = makeMe.aClosureEvidence.othersRemoved.please();
  assert.equal(
    admissionClosureVerdict(evidence).reason,
    "closure rewrote or removed other trunk content",
  );
});
