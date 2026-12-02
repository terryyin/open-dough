// A lead reading (./ci-proof-leads.mjs) when GitHub refuses its route, lists
// no usable attempt, or the attempt kept no summary: each is a one-line gap,
// and a summary the project retains elsewhere through --summary then ranks.
// Attempts at revisions local Git lacks add no gap, also when a failed
// attempt is read. Which retained summaries are refused:
// ./ci-proof-leads-retained.test.mjs; choosing and labelling the attempt:
// ./ci-proof-leads.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { leadsReport } from "../../../src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs";
import {
  gapsOf,
  gitHubHolding,
  lineOf,
  retainedSummary,
} from "./ci-proof-leads-test-fixtures.mjs";

const repository = "owner/repo";

// A project whose Intent location `tests` holds shell checks.
const project = makeMe.aRepository
  .withRevision("requested", {
    files: {
      ".planning/open-dough.json": `${JSON.stringify(
        makeMe.intentSettings
          .withLocations(
            makeMe.anIntentLocation
              .at("tests")
              .ofKind("shell", ["*.sh"])
              .please(),
          )
          .please(),
      )}\n`,
      "tests/a.sh": "echo a\n",
    },
  })
  .please();

// The summary of RUN, a run attempt at a revision, in REPOSITORY.
const summaryOf = (run, inRepository = repository) =>
  makeMe.aCiProofSummary
    .inRepository(inRepository)
    .ofRun(run)
    .withEntries(
      makeMe.aCiProofEntry
        .at("tests")
        .counting(1, "case")
        .withFile("tests/a.sh", { durationMs: 2500 })
        .please(),
    )
    .please();

test("GitHub refusing the run listing is a one-line gap, and the retained summary then ranks as it names its attempt", async (t) => {
  const { integration: checkout, revisions } = await materializeLocalCheckout(
    t,
    project,
  );
  const github = gitHubHolding({ repository, runs: [], refused: () => true });

  const refused = await leadsReport(
    { directory: checkout, repository },
    { gitHub: github.asks },
  );

  assert.equal(refused.ranked, false);
  assert.deepEqual(gapsOf(refused.text), [
    "GitHub Actions workflow ci.yml could not list its attempts: GitHub request repos/owner/repo/actions/workflows/ci.yml failed: HTTP 403",
  ]);
  assert.equal(
    lineOf(refused.text, "Leads"),
    "Leads          none: no summary could be read; see the gaps",
  );

  const summaryFile = retainedSummary(
    t,
    summaryOf({ runId: 41, runAttempt: 1, revision: revisions.requested }),
  );
  const retained = await leadsReport(
    { directory: checkout, repository, summaryFile },
    { gitHub: github.asks },
  );

  assert.equal(retained.ranked, true);
  assert.equal(
    lineOf(retained.text, "Source"),
    `Source         summary file ${summaryFile}, its attempt as it names it, unconfirmed by CI`,
  );
  assert.equal(
    lineOf(retained.text, "Attempt"),
    `Attempt        run 41 attempt 1 (unconfirmed) at ${revisions.requested}`,
  );
  assert.equal(
    lineOf(retained.text, "Compatibility"),
    "Compatibility  the attempt tested the requested revision",
  );
  assert.match(retained.text, /tests\/a\.sh\n/);
});

test("GitHub refusing an attempt's summary is a one-line gap naming that run and attempt", async (t) => {
  const { integration: checkout, revisions } = await materializeLocalCheckout(
    t,
    project,
  );
  const github = gitHubHolding({
    repository,
    runs: [
      makeMe.aCiRun
        .with({
          id: 41,
          attempt: 2,
          headSha: revisions.requested,
          conclusion: "success",
        })
        .please(),
    ],
    refused: (route) => route.includes("/artifacts"),
  });

  const { text, ranked } = await leadsReport(
    { directory: checkout, repository },
    { gitHub: github.asks },
  );

  assert.equal(ranked, false);
  assert.equal(
    lineOf(text, "Attempt"),
    `Attempt        run 41 attempt 2 (success) at ${revisions.requested}`,
  );
  assert.deepEqual(gapsOf(text), [
    "GitHub Actions workflow ci.yml could not give run 41 attempt 2's summary: GitHub request repos/owner/repo/actions/runs/41/artifacts?name=ci-proof-summary-attempt-2&per_page=100 failed: HTTP 403",
  ]);
});

test("CI listing no completed attempt at the requested revision or an ancestor is a one-line gap naming how many it listed, attempts at revisions local Git lacks add none, and nothing ranks", async (t) => {
  const { integration: checkout } = await materializeLocalCheckout(t, project);
  const github = gitHubHolding({
    repository,
    runs: [
      makeMe.aCiRun
        .with({ id: 41, headSha: "f".repeat(40), conclusion: "success" })
        .please(),
    ],
  });

  const { text, ranked } = await leadsReport(
    { directory: checkout, repository },
    { gitHub: github.asks },
  );

  assert.equal(ranked, false);
  assert.deepEqual(gapsOf(text), [
    "GitHub Actions workflow ci.yml lists no completed attempt at the requested revision or an ancestor among its 1 newest",
  ]);
});

test("a failed attempt read as the fallback states its partial proof in one gap line, and attempts at revisions local Git lacks add none", async (t) => {
  const { integration: checkout, revisions } = await materializeLocalCheckout(
    t,
    project,
  );
  const github = gitHubHolding({
    repository,
    runs: [
      makeMe.aCiRun
        .with({ id: 43, headSha: "f".repeat(40), conclusion: "success" })
        .please(),
      makeMe.aCiRun
        .with({ id: 42, headSha: revisions.requested, conclusion: "failure" })
        .please(),
    ],
    summaries: {
      42: summaryOf({
        runId: 42,
        runAttempt: 1,
        revision: revisions.requested,
      }),
    },
  });

  const { text, ranked } = await leadsReport(
    { directory: checkout, repository },
    { gitHub: github.asks },
  );

  assert.equal(ranked, true);
  assert.equal(
    lineOf(text, "Attempt"),
    `Attempt        run 42 attempt 1 (failure) at ${revisions.requested}`,
  );
  assert.deepEqual(gapsOf(text), [
    "the attempt read ended failure: its proof may be partial; its failed, missing and untimed results are listed here",
  ]);
});

test("an attempt that kept no summary artifact is a one-line gap, and nothing ranks", async (t) => {
  const { integration: checkout, revisions } = await materializeLocalCheckout(
    t,
    project,
  );
  const github = gitHubHolding({
    repository,
    runs: [
      makeMe.aCiRun
        .with({ id: 41, headSha: revisions.requested, conclusion: "success" })
        .please(),
    ],
  });

  const { text, ranked } = await leadsReport(
    { directory: checkout, repository },
    { gitHub: github.asks },
  );

  assert.equal(ranked, false);
  assert.equal(
    lineOf(text, "Leads"),
    "Leads          none: the run kept no summary artifact for this attempt",
  );
  assert.deepEqual(gapsOf(text), [
    "GitHub Actions workflow ci.yml gave no usable summary for run 41 attempt 1",
  ]);
});
