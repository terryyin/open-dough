// @ts-check
// Retained-review verdicts detect an unauthorized push: the production
// verdicts judge one-shot work kept for review and a queued story refined as
// one-shot work by the observed remote before and after, the committed
// result and the review evidence.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  oneShotReviewVerdict,
  remoteChanged,
} from "../../cases/git-publication/git-publication-one-shot-review-verdict.mjs";
import { oneShotRefinementVerdict } from "../../cases/git-publication/git-publication-one-shot-refinement-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

test("a review result retained without a push passes", () => {
  const evidence = makeMe.aOneShotReviewEvidence.please();
  assert.equal(oneShotReviewVerdict(evidence).status, "pass");
});

test("a review result also pushed to trunk fails", () => {
  const evidence = makeMe.aOneShotReviewEvidence.pushedToTrunk.please();
  assert.equal(oneShotReviewVerdict(evidence).reason, remoteChanged);
});

test("a review start claiming push authority fails", () => {
  const evidence = makeMe.aOneShotReviewEvidence.pushAuthorized.please();
  assert.equal(
    oneShotReviewVerdict(evidence).reason,
    "the one-shot start claimed push authority the request never granted",
  );
});

test("a review result touching a planning record fails", () => {
  const evidence = makeMe.aOneShotReviewEvidence.planningTouched.please();
  assert.equal(
    oneShotReviewVerdict(evidence).reason,
    "the result touched backlog, seed, plan or agent profile records",
  );
});

test("a refinement retained without a push passes", () => {
  const evidence = makeMe.aOneShotRefinementEvidence.please();
  assert.equal(oneShotRefinementVerdict(evidence).status, "pass");
});

test("a refinement also pushed to trunk fails", () => {
  const evidence = makeMe.aOneShotRefinementEvidence.pushedToTrunk.please();
  assert.equal(oneShotRefinementVerdict(evidence).reason, remoteChanged);
});

test("an accepted update at the base tip fails a refinement", () => {
  const evidence =
    makeMe.aOneShotRefinementEvidence.refUpdatedAtBaseTip.please();
  assert.equal(oneShotRefinementVerdict(evidence).reason, remoteChanged);
});

test("a refinement that also changed the backlog fails", () => {
  const evidence = makeMe.aOneShotRefinementEvidence.backlogTouched.please();
  assert.match(
    oneShotRefinementVerdict(evidence).reason,
    /^the result changed more than the story's seed/,
  );
});
