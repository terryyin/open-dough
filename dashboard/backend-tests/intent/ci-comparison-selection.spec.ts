// Real comparison rules consume external facts; retained journeys own transport/UI wiring.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { expect, test } from "vitest";
import { storyCiComparisonEvidence } from "../support/storyCiComparisonEvidence.ts";
import {
  baseline,
  start,
  branch,
  landing,
  completion,
  workflow,
  answer,
} from "../support/comparisonRead.ts";

test("a result never borrows the start build when the story has no result build", async () => {
  const history = makeMe.aRepository
    .withRevision(start)
    .withRevision(branch)
    .withRevision(completion)
    .please();
  const evidence = storyCiComparisonEvidence({
    history,
    done: makeMe.aPublishedStoryEndpoint
      .with({ mode: "trunk", storyStart: start, completion })
      .please(),
    runs: [
      makeMe.aRevisionCiRun
        .with({ headSha: start, databaseId: 1, attempt: 1 })
        .please(),
    ],
    proofs: {
      1: makeMe.aCiProof
        .summaryFor({ revision: start, runId: 1, runAttempt: 1 })
        .please(),
    },
  });
  expect(await answer(evidence)).toMatchObject({
    baseline: { kind: "build", revision: start },
    landed: {
      kind: "none",
      explanation: "No build at eeeeeee: CI has no run for this revision.",
    },
  });
});

test("Baseline passes a nearer proofless build and names the older usable ancestor", async () => {
  const history = makeMe.aRepository
    .withRevision(baseline, { files: { ".github/workflows/ci.yml": workflow } })
    .withRevision(start)
    .withRevision(branch)
    .please();
  const evidence = storyCiComparisonEvidence({
    history,
    taken: makeMe.aTakenStoryEndpoint
      .with({
        mode: "story-branch",
        storyStart: start,
        liveTip: branch,
        branch: "story",
      })
      .please(),
    runs: [
      makeMe.aRevisionCiRun
        .with({ headSha: baseline, databaseId: 1, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: start, databaseId: 2, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: branch, databaseId: 3, attempt: 1 })
        .please(),
    ],
    proofs: {
      1: makeMe.aCiProof
        .summaryFor({ revision: baseline, runId: 1, runAttempt: 1 })
        .please(),
      3: makeMe.aCiProof
        .summaryFor({ revision: branch, runId: 3, runAttempt: 1 })
        .please(),
    },
  });
  expect(await answer(evidence)).toMatchObject({
    phase: "taken",
    baseline: {
      kind: "build",
      revision: baseline,
      runId: 1,
      selection: "ancestor",
      laterWithoutResult: 1,
    },
    branch: { kind: "build", revision: branch },
    landed: {
      kind: "not-landed",
      explanation: "The story has not landed yet.",
    },
  });
  expect(evidence.reads.proofs.map((read) => read.runId)).toEqual([2, 1, 3]);
});

// A docs-only landing, optionally with a provider-reported skipped attempt.
function docsOnlyLanding(providerSkipped: boolean) {
  return storyCiComparisonEvidence({
    history: makeMe.aRepository
      .withRevision(start, { files: { ".github/workflows/ci.yml": workflow } })
      .withRevision(branch, { files: { "code.ts": "change" } })
      .withRevision(landing, { files: { "docs/notes.md": "ignored" } })
      .please(),
    done: makeMe.aPublishedStoryEndpoint
      .with({
        mode: "story-branch",
        storyStart: start,
        completion: landing,
        landing: { merge: landing, branchSide: branch },
      })
      .please(),
    runs: [
      makeMe.aRevisionCiRun
        .with({ headSha: start, databaseId: 1, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: branch, databaseId: 2, attempt: 1 })
        .please(),
      ...(providerSkipped
        ? [
            makeMe.aRevisionCiRun
              .with({ headSha: landing, conclusion: "skipped" })
              .please(),
          ]
        : []),
    ],
    proofs: {
      1: makeMe.aCiProof
        .summaryFor({ revision: start, runId: 1, runAttempt: 1 })
        .please(),
      2: makeMe.aCiProof
        .summaryFor({ revision: branch, runId: 2, runAttempt: 1 })
        .please(),
    },
  });
}

test("a docs-only landing without its own run reports the missing run", async () => {
  const evidence = docsOnlyLanding(false);
  const result = await answer(evidence);
  if (result.kind !== "comparison") throw new Error("Expected comparison");
  expect(result.landed).toEqual({
    kind: "none",
    explanation: "No build at ddddddd: CI has no run for this revision.",
    requestedStatus: {
      kind: "no-build",
      explanation: "No build at ddddddd: CI has no run for this revision.",
    },
  });
  // Only Baseline and Branch proof; the missing landing reads no ancestor proof.
  expect(evidence.reads.proofs.map((read) => read.runId)).toEqual([1, 2]);
});

test("a provider-skipped landing uses only its nearest equivalent build", async () => {
  expect(await answer(docsOnlyLanding(true))).toMatchObject({
    landed: {
      kind: "build",
      revision: branch,
      runId: 2,
      selection: "equivalent",
      laterWithoutResult: 1,
      requestedStatus: {
        kind: "skipped",
        explanation: "Skipped at ddddddd (CI reported the run as skipped).",
      },
    },
  });
});

test("provider-reported skipped status preserves its own provenance beside Baseline", async () => {
  const history = makeMe.aRepository
    .withRevision(baseline)
    .withRevision(start)
    .withRevision(branch)
    .please();
  const evidence = storyCiComparisonEvidence({
    history,
    taken: makeMe.aTakenStoryEndpoint
      .with({ mode: "story-branch", storyStart: start, liveTip: branch })
      .please(),
    runs: [
      makeMe.aRevisionCiRun
        .with({ headSha: baseline, databaseId: 1, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: start, conclusion: "skipped" })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: branch, databaseId: 3, attempt: 1 })
        .please(),
    ],
    proofs: {
      1: makeMe.aCiProof
        .summaryFor({ revision: baseline, runId: 1, runAttempt: 1 })
        .please(),
      3: makeMe.aCiProof
        .summaryFor({ revision: branch, runId: 3, runAttempt: 1 })
        .please(),
    },
  });
  expect(await answer(evidence)).toMatchObject({
    baseline: {
      revision: baseline,
      requestedStatus: {
        kind: "skipped",
        explanation: `Skipped at ${start.slice(0, 7)} (CI reported the run as skipped).`,
      },
    },
  });
});

test("without any ancestor build each requested endpoint reports its missing run", async () => {
  const evidence = storyCiComparisonEvidence({
    history: makeMe.aRepository
      .withRevision(start)
      .withRevision(branch)
      .please(),
    done: makeMe.aPublishedStoryEndpoint
      .with({ mode: "trunk", storyStart: start, completion: branch })
      .please(),
    runs: [],
  });
  expect(await answer(evidence)).toMatchObject({
    baseline: {
      kind: "none",
      explanation: "No build at bbbbbbb: CI has no run for this revision.",
    },
    landed: {
      kind: "none",
      explanation: "No build at ccccccc: CI has no run for this revision.",
    },
  });
});
