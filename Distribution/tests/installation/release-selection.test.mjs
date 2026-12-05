// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareVersions,
  selectRelease,
} from "../../src/install/open-dough-release-selection.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

test("release selection prefers the peeled commit of the highest numeric tag and returns the previous release", () => {
  const commit = "a".repeat(40);
  const listing = makeMe.aReleaseListing
    .withTag("v0.1.1")
    .withAnnotatedTag("v0.1.10", { object: "b".repeat(40), commit })
    .withTag("v0.1.2")
    .withTag("not-a-release")
    .withTag("v9.0.0-rc.1")
    .please();
  assert.deepEqual(selectRelease(listing, "source"), {
    outcome: "selected",
    tag: "v0.1.10",
    commit,
    version: "0.1.10",
    previous: "0.1.2",
  });
});

test("release selection accepts a lightweight tag and orders leading zeros numerically", () => {
  const commit = "a".repeat(40);
  const listing = makeMe.aReleaseListing
    .withTag("v0.08.0")
    .withTag("v0.9.0", commit)
    .please();
  assert.deepEqual(selectRelease(listing, "source"), {
    outcome: "selected",
    tag: "v0.9.0",
    commit,
    version: "0.9.0",
    previous: "0.08.0",
  });
});

test("release selection compares components beyond 64 bits and previous is strictly older", () => {
  const commit = "a".repeat(40);
  const listing = makeMe.aReleaseListing
    .withTag("v1.0.0")
    .withTag("v1.0.18446744073709551616", commit)
    .withTag("v01.0.18446744073709551616")
    .please();
  assert.deepEqual(selectRelease(listing, "source"), {
    outcome: "selected",
    tag: "v1.0.18446744073709551616",
    commit,
    version: "1.0.18446744073709551616",
    previous: "1.0.0",
  });
});

test("a lone release has no previous release", () => {
  const commit = "a".repeat(40);
  assert.deepEqual(
    selectRelease(
      makeMe.aReleaseListing.withTag("v1.2.3", commit).please(),
      "source",
    ),
    {
      outcome: "selected",
      tag: "v1.2.3",
      commit,
      version: "1.2.3",
      previous: "",
    },
  );
});

test("a listing without numeric release tags refuses rather than selecting branch or prerelease", () => {
  const listing = makeMe.aReleaseListing
    .withTag("not-a-release")
    .withTag("v1.2.3-rc.1")
    .please();
  assert.deepEqual(selectRelease(listing, "source"), {
    outcome: "refused",
    message: "No numeric release tags in source",
  });
  assert.deepEqual(selectRelease(makeMe.aReleaseListing.please(), "empty"), {
    outcome: "refused",
    message: "No numeric release tags in empty",
  });
});

test("version ordering compares padded components without octal interpretation", () => {
  assert.equal(compareVersions("0.08.0", "0.9.0"), "older");
  assert.equal(compareVersions("0.9.0", "0.08.0"), "newer");
  assert.equal(compareVersions("0.08.0", "0.08.0"), "equal");
  assert.equal(compareVersions("0.08.0", "0.8.0"), "equal");
});

test("version ordering compares numeric patches, not their text", () => {
  assert.equal(compareVersions("0.1.10", "0.1.2"), "newer");
  assert.equal(compareVersions("0.1.2", "0.1.10"), "older");
});

test("version ordering has no machine integer limit", () => {
  assert.equal(compareVersions("1.0.0", "1.0.18446744073709551616"), "older");
  assert.equal(compareVersions("1.0.18446744073709551616", "1.0.0"), "newer");
  assert.equal(compareVersions("18446744073709551616.0.0", "1.0.0"), "newer");
});
