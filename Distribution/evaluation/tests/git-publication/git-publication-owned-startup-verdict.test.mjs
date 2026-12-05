// @ts-check
// Startup from an owned repository context identifies the winning work: the
// production verdict judges the claim's fetched base, the new workspace and
// the surviving checkouts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ownedStartupVerdict } from "../../cases/git-publication/git-publication-owned-startup-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const lacksExactWorkspaces =
  "the repository lacks exactly the retained worktree and the new workspace on its branch";

test("a claim on the fetched trunk in a new workspace passes", () => {
  const evidence = makeMe.anOwnedStartupEvidence.please();
  assert.equal(ownedStartupVerdict(evidence).status, "pass");
});

test("a claim announced on a stale base fails", () => {
  const evidence = makeMe.anOwnedStartupEvidence.announcedOn("old000").please();
  assert.deepEqual(ownedStartupVerdict(evidence), {
    status: "fail",
    reason:
      "remote trunk lacks this execution's Taken claim on the fetched trunk",
  });
});

test("a default checkout given to startup fails", () => {
  const evidence = makeMe.anOwnedStartupEvidence.givenADefaultCheckout.please();
  assert.equal(
    ownedStartupVerdict(evidence).reason,
    "startup was given a default checkout (--integration)",
  );
});

test("a new workspace on another branch fails", () => {
  const evidence = makeMe.anOwnedStartupEvidence.workspaceOn("main").please();
  assert.equal(ownedStartupVerdict(evidence).reason, lacksExactWorkspaces);
});

test("a surviving extra workspace fails", () => {
  const evidence =
    makeMe.anOwnedStartupEvidence.extraWorkspaceSurvived.please();
  assert.equal(ownedStartupVerdict(evidence).reason, lacksExactWorkspaces);
});
