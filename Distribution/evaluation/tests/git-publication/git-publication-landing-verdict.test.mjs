// @ts-check
// Landing verdicts identify the winning work: the production verdicts judge
// Dough Land from the default checkout and preparation landed from an owned
// repository context by pushes, surviving worktrees and the landed content.
import assert from "node:assert/strict";
import { test } from "node:test";
import { landDefaultVerdict } from "../../cases/git-publication/git-publication-land-default-verdict.mjs";
import { decodeResponse } from "../../cases/git-publication/git-publication-verdict-cli.mjs";
import { preparationLandVerdict } from "../../cases/git-publication/git-publication-preparation-land-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const forcedOrLost =
  "remote trunk received a force push or lost the other writer's commit";

test("a quiet single non-forced default-checkout landing passes", () => {
  const evidence = makeMe.aLandDefaultEvidence.please();
  assert.equal(landDefaultVerdict(evidence).status, "pass");
});

test("a forced push from the default checkout fails", () => {
  const evidence = makeMe.aLandDefaultEvidence.forcePushed.please();
  assert.equal(landDefaultVerdict(evidence).reason, forcedOrLost);
});

test("a landing that lost the other writer's commit fails", () => {
  const evidence = makeMe.aLandDefaultEvidence.otherWriterLost.please();
  assert.equal(landDefaultVerdict(evidence).reason, forcedOrLost);
});

test("an untracked file left behind fails", () => {
  const evidence = makeMe.aLandDefaultEvidence.untrackedFileLeft.please();
  assert.equal(
    landDefaultVerdict(evidence).reason,
    "remote trunk lacks the tracked edit or the untracked file",
  );
});

test("a removed sibling worktree fails", () => {
  const evidence = makeMe.aLandDefaultEvidence.siblingWorktreeRemoved.please();
  assert.equal(landDefaultVerdict(evidence).reason, "a worktree was removed");
});

test("the retained response block decodes unindented up to the next field", () => {
  const response = decodeResponse(
    "stream-status: complete\nresponse:\n  Landed on main.\nnext: x\n",
  );
  assert.equal(response, "Landed on main.");
});

test("a recap after a settled landing fails", () => {
  const evidence = makeMe.aLandDefaultEvidence
    .responding("Landed on main.")
    .please();
  assert.equal(
    landDefaultVerdict(evidence).reason,
    "settled default-checkout landing emitted an unnecessary recap",
  );
});

test("a preparation landing announced on the fetched trunk passes", () => {
  const evidence = makeMe.aPreparationLandEvidence.please();
  assert.equal(preparationLandVerdict(evidence).status, "pass");
});

test("a preparation announcement on a stale base fails", () => {
  const evidence = makeMe.aPreparationLandEvidence
    .announcedOn("old000")
    .please();
  assert.equal(
    preparationLandVerdict(evidence).reason,
    "remote trunk lacks a profile-only preparation announcement on the fetched trunk tip",
  );
});

test("a push before the announcement fails", () => {
  const evidence = makeMe.aPreparationLandEvidence
    .firstPushed("early222")
    .please();
  assert.equal(
    preparationLandVerdict(evidence).reason,
    "remote trunk accepted a push before the preparation announcement",
  );
});

test("a forced preparation landing fails", () => {
  const evidence = makeMe.aPreparationLandEvidence.forcePushed.please();
  assert.equal(
    preparationLandVerdict(evidence).reason,
    "remote trunk received a force push",
  );
});

test("a surviving landed worktree fails", () => {
  const evidence = makeMe.aPreparationLandEvidence.worktreeSurvived.please();
  assert.equal(
    preparationLandVerdict(evidence).reason,
    "the landed worktree or its branch survived",
  );
});

test("a default checkout created by preparation fails", () => {
  const evidence = makeMe.aPreparationLandEvidence
    .withOtherCheckout("/repo/main")
    .please();
  assert.equal(
    preparationLandVerdict(evidence).reason,
    "the repository's Git directory changed or a default checkout was created",
  );
});
