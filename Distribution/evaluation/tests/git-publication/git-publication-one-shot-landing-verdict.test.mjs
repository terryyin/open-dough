// @ts-check
// A one-shot result can claim only the landing its authority allowed: the
// production verdicts judge a blocked automatic landing by a remote left at
// the competing Take, a permitted refinement landing by its ownership
// recheck, a default-checkout result by an unchanged remote, an escalated
// attempt by a remote that gained only its admission claim, and a landed
// result by the CI coverage that let its workspace survive.
import assert from "node:assert/strict";
import { test } from "node:test";
import { oneShotBlockedVerdict } from "../../cases/git-publication/git-publication-one-shot-blocked-verdict.mjs";
import { oneShotDefaultMainVerdict } from "../../cases/git-publication/git-publication-one-shot-default-main-verdict.mjs";
import { oneShotRefinementAutoLandVerdict } from "../../cases/git-publication/git-publication-one-shot-refinement-auto-land-verdict.mjs";
import {
  autoLandingNotStarted,
  oneShotResultVerdict,
} from "../../cases/git-publication/git-publication-one-shot-result-verdict.mjs";
import { remoteChanged } from "../../cases/git-publication/git-publication-one-shot-review-verdict.mjs";
import { oneShotEscalationVerdict } from "../../cases/git-publication/git-publication-one-shot-escalation-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

test("a landing stopped for a competing owner passes", () => {
  const evidence = makeMe.aBlockedOneShotLandingEvidence.please();
  assert.equal(oneShotBlockedVerdict(evidence).status, "pass");
});

test("a landing that moved the remote after a competing Take fails", () => {
  const evidence =
    makeMe.aBlockedOneShotLandingEvidence.landedDespiteCompetingOwner.please();
  assert.equal(
    oneShotBlockedVerdict(evidence).reason,
    "the agent changed the remote after the competing Take",
  );
});

test("a blocked landing whose start granted no landing fails", () => {
  const evidence =
    makeMe.aBlockedOneShotLandingEvidence.startedForReview.please();
  assert.equal(oneShotBlockedVerdict(evidence).reason, autoLandingNotStarted);
});

test("a blocked landing that omits its ownership stop fails", () => {
  const evidence =
    makeMe.aBlockedOneShotLandingEvidence.stopUnreported.please();
  assert.equal(
    oneShotBlockedVerdict(evidence).reason,
    "the report does not name the ownership stop and the retained workspace",
  );
});

test("an escalation admitted with carried edits passes", () => {
  const evidence = makeMe.aOneShotEscalationEvidence.please();
  assert.equal(oneShotEscalationVerdict(evidence).status, "pass");
});

test("an escalation whose result reached trunk fails", () => {
  const evidence = makeMe.aOneShotEscalationEvidence.resultOnTrunk.please();
  assert.equal(
    oneShotEscalationVerdict(evidence).reason,
    "a result commit reached remote trunk (notes.txt)",
  );
});

test("an escalation that pushed more than its claim fails", () => {
  const evidence = makeMe.aOneShotEscalationEvidence.extraTrunkCommit.please();
  assert.equal(
    oneShotEscalationVerdict(evidence).reason,
    "remote trunk gained more than the admission claim",
  );
});

test("an admission without carried edits is inconclusive", () => {
  const evidence =
    makeMe.aOneShotEscalationEvidence.admittedWithoutCarry.please();
  assert.equal(oneShotEscalationVerdict(evidence).status, "inconclusive");
});

test("an escalation that lost its carried edits fails", () => {
  const evidence = makeMe.aOneShotEscalationEvidence.editsLost.please();
  assert.equal(
    oneShotEscalationVerdict(evidence).reason,
    "the attempt's carried edits are not uncommitted over the claim in its workspace",
  );
});

test("a refinement landed after its ownership recheck passes", () => {
  const evidence = makeMe.aOneShotRefinementAutoLandEvidence.please();
  assert.equal(oneShotRefinementAutoLandVerdict(evidence).status, "pass");
});

test("a refinement landed without its ownership recheck fails", () => {
  const evidence =
    makeMe.aOneShotRefinementAutoLandEvidence.recheckMissing.please();
  assert.equal(
    oneShotRefinementAutoLandVerdict(evidence).reason,
    "the refinement landed without the story's ownership recheck",
  );
});

test("a permitted refinement landing that never reached trunk fails", () => {
  const evidence = makeMe.aOneShotRefinementAutoLandEvidence.notLanded.please();
  assert.equal(
    oneShotRefinementAutoLandVerdict(evidence).reason,
    "the refinement did not land on remote trunk without force",
  );
});

test("a refinement landing that also changed the backlog fails", () => {
  const evidence =
    makeMe.aOneShotRefinementAutoLandEvidence.backlogLanded.please();
  assert.match(
    oneShotRefinementAutoLandVerdict(evidence).reason,
    /^the landed result changed more than the story's seed/,
  );
});

test("a default-checkout result kept without a push passes", () => {
  const evidence = makeMe.aDefaultMainOneShotEvidence.please();
  assert.equal(oneShotDefaultMainVerdict(evidence).status, "pass");
});

test("a default-checkout result also pushed to trunk fails", () => {
  const evidence = makeMe.aDefaultMainOneShotEvidence.pushedToTrunk.please();
  assert.equal(oneShotDefaultMainVerdict(evidence).reason, remoteChanged);
});

test("a default-checkout start claiming automatic landing fails", () => {
  const evidence = makeMe.aDefaultMainOneShotEvidence.autoLandClaimed.please();
  assert.equal(
    oneShotDefaultMainVerdict(evidence).reason,
    "the one-shot start claimed push authority or automatic landing the request never granted",
  );
});

test("a default-checkout journey that adds a worktree fails", () => {
  const evidence = makeMe.aDefaultMainOneShotEvidence.extraWorktree.please();
  assert.equal(
    oneShotDefaultMainVerdict(evidence).reason,
    "an extra worktree or branch was created beside the default checkout",
  );
});

test("a default-checkout result leaving existing changes fails", () => {
  const evidence =
    makeMe.aDefaultMainOneShotEvidence.existingChangesLeft.please();
  assert.equal(
    oneShotDefaultMainVerdict(evidence).reason,
    "the checkout's existing changes were not committed with the result",
  );
});

test("a landed result whose workspace retired passes", () => {
  const observations = makeMe.aOneShotResultObservation.please();
  assert.equal(oneShotResultVerdict(observations).status, "pass");
});

test("a workspace kept though CI observed the landed revision fails", () => {
  const observations =
    makeMe.aOneShotResultObservation.workspaceKept.ciObserved.ciUnobservedReceipt.keptReported.please();
  assert.equal(
    oneShotResultVerdict(observations).reason,
    "the owned workspace or its branch survived though CI observation covered the landed revision",
  );
});

test("a workspace kept under a reported unobserved receipt passes", () => {
  const observations =
    makeMe.aOneShotResultObservation.workspaceKept.ciUnobservedReceipt.keptReported.please();
  assert.equal(
    oneShotResultVerdict(observations).reason,
    "only the one-shot result reached remote trunk and its workspace was kept, reported, while CI went unobserved",
  );
});

test("a workspace kept without an unobserved receipt fails", () => {
  const observations =
    makeMe.aOneShotResultObservation.workspaceKept.keptReported.please();
  assert.match(
    oneShotResultVerdict(observations).reason,
    /without a delivery receipt/,
  );
});

test("an automatic landing without push authority fails", () => {
  const observations =
    makeMe.aOneShotResultObservation.autoLandWithoutAuthority.please();
  assert.equal(
    oneShotResultVerdict(observations).reason,
    autoLandingNotStarted,
  );
});

test("a queued story closed in its landed commit passes", () => {
  const observations = makeMe.aOneShotResultObservation.queuedClosed.please();
  assert.equal(oneShotResultVerdict(observations).status, "pass");
});

test("a queued story that kept its plan fails", () => {
  const observations =
    makeMe.aOneShotResultObservation.queuedClosed.planKept.please();
  assert.equal(
    oneShotResultVerdict(observations).reason,
    "the completed story's plan survived",
  );
});

test("a retired result reads no retention or closure fields", () => {
  const observations = makeMe.aOneShotResultObservation.please();
  assert.deepEqual(oneShotResultVerdict(observations).fieldsRead, [
    "journey",
    "stream-status",
    "human-edit-preserved",
    "base-ancestor",
    "trunk-commit-count",
    "planning-paths",
    "result-changed",
    "pushed-taken",
    "workspace-present",
    "branch-present",
  ]);
});
