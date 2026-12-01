// A Landed collection pass judges later builds at the trunk the shared
// refresh verifies, not the execution checkout's tracking ref, and a failed
// check leaves a new judgment pending for a read until origin returns.
import { execFileSync } from "node:child_process";
import { renameSync } from "node:fs";
import { expect, onTestFinished, test, vi } from "vitest";
import { githubApi } from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { ciProofArtifactReader } from "../../server/ciProofArtifact.ts";
import { collectProjectLandedCi } from "../../server/landedCiCollection.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { verifiedSnapshot } from "../../server/verifiedBranchHistory.ts";
import { answer, branch } from "../support/comparisonRead.ts";
import { storyCiComparisonEvidence } from "../support/storyCiComparisonEvidence.ts";
import { proofSummaryForEntry } from "../../test-support/support/ciProofArtifacts.ts";
import { archiveOf, listedArtifact } from "../support/ciProofMemory.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";

const source = makeMe.aPublishedSource.openDough.please();
const history = makeMe.aRepository
  .takingStories({ identity: "SEED-1#landed", title: "Landed" })
  .withRevision("landed", { files: { "landed.txt": "Earlier landing\n" } })
  .withRevision("later", { files: { "later.txt": "Later trunk build\n" } })
  .please();

test("a stale checkout ref leaves the later build at the verified trunk, and an unverified trunk waits for a read until origin returns", async () => {
  const { repository: checkout, home } =
    await configuredFixtureProject(history);
  const repository = checkout.integration;
  const { base, landed, later } = checkout.revisions;
  let reuseMs = 60_000;
  const refresh = new ProjectRefresh({ reuseMs: () => reuseMs });
  const stopped = new AbortController();
  onTestFinished(async () => {
    stopped.abort();
    await refresh.close();
  });
  execFileSync("git", ["update-ref", "refs/remotes/origin/main", landed], {
    cwd: repository,
  });

  const cancelled = makeMe.aLaunchLanding
    .capturedFrom({ repository })
    .comparing({ base, revision: landed })
    .receivedAt("2026-11-05T14:00:00.000Z")
    .please();
  const exact = makeMe.aLaunchLanding
    .capturedFrom({ repository })
    .comparing({ base: landed, revision: later })
    .deliveredAs({
      delivery: "30000000-0000-4000-8000-000000000001",
      receipt: "30000000-0000-4000-8000-000000000002",
    })
    .receivedAt("2026-11-05T15:00:00.000Z")
    .please();
  const startedAt = "2026-11-06T10:00:00Z";
  const laterRun = makeMe.aCiRun
    .with({
      id: 304,
      attempt: 1,
      headSha: later,
      startedAt,
      completedAt: "2026-11-06T10:01:00Z",
    })
    .please();
  const cancelledRun = makeMe.aCiRun
    .with({
      id: 303,
      headSha: landed,
      conclusion: "cancelled",
      startedAt: cancelled.receivedAt,
      completedAt: cancelled.receivedAt,
    })
    .please();
  const subject = makeMe.aCiProofRun
    .with({ runId: 304, runAttempt: 1, revision: later })
    .please();
  const summary = proofSummaryForEntry(
    { repository: source.repository, runId: 304, attempt: 1, revision: later },
    makeMe.aCiProofEntry.at("tests").counting(1).please(),
  );
  const github = vi.fn(
    githubApi(({ commit }: { commit?: string }) =>
      commit === landed ? [cancelledRun] : commit === later ? [laterRun] : [],
    ),
  );
  const artifact = ciProofArtifactReader({
    listing: () =>
      Promise.resolve({ artifacts: [listedArtifact(subject, 1304)] }),
    archive: () => Promise.resolve(archiveOf(summary)),
  });
  const pass = (receipts: readonly (typeof cancelled)[]) =>
    collectProjectLandedCi(
      { source, receipts, repository, stopped: stopped.signal, refresh, home },
      { runs: { github }, proofs: { artifact } },
    );

  const recording = stubRemoteRequestRecording(checkout.fixture);
  await pass([cancelled]);
  expect(recording.fetchesIn(repository)).toBe(0);
  expect(
    recording.requests().filter((request) => request.command === "ls-remote"),
    "one shared origin check answers the pass",
  ).toHaveLength(1);
  expect(github.mock.calls.length).toBeGreaterThan(0);
  expect(
    (await keptLandedCiHistory(source.id, home)).landings[cancelled.receipt]
      ?.observed,
  ).toMatchObject({ kind: "build", build: "run/304/1", selection: "later" });

  // A fresh Intent comparison at the same refresh's verified trunk selects
  // the same later attempt.
  const verified = await verifiedSnapshot(source, refresh, stopped.signal);
  const evidence = storyCiComparisonEvidence({
    history: makeMe.aRepository
      .withRevision(base)
      .withRevision(branch)
      .withRevision(landed, { parents: [base, branch] })
      .withRevision(later)
      .please(),
    done: makeMe.aPublishedStoryEndpoint
      .with({
        mode: "story-branch",
        storyStart: base,
        completion: landed,
        landing: { merge: landed, branchSide: branch },
      })
      .please(),
    runs: [
      makeMe.aRevisionCiRun
        .with({ headSha: base, databaseId: 1, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: branch, databaseId: 2, attempt: 1 })
        .please(),
      makeMe.aRevisionCiRun
        .with({
          headSha: landed,
          databaseId: 303,
          attempt: 1,
          conclusion: "cancelled",
        })
        .please(),
      makeMe.aRevisionCiRun
        .with({ headSha: later, databaseId: 304, attempt: 1 })
        .please(),
    ],
    proofs: {
      304: makeMe.aCiProof
        .summaryFor({ revision: later, runId: 304, runAttempt: 1 })
        .please(),
    },
  });
  expect(
    await answer({
      ...evidence,
      source: {
        ...evidence.source,
        // The Done facts answer at the refresh's verified trunk.
        endpoints: async (identity) => {
          const answered = await evidence.source.endpoints(identity);
          return answered.phase === "done" &&
            answered.endpoints.kind === "facts"
            ? {
                ...answered,
                endpoints: {
                  ...answered.endpoints,
                  trunk: verified?.trunk ?? "",
                },
              }
            : answered;
        },
      },
    }),
  ).toMatchObject({
    landed: {
      kind: "build",
      revision: later,
      runId: 304,
      runAttempt: 1,
      selection: "later",
    },
  });
  expect(
    recording.requests().filter((request) => request.command === "ls-remote"),
    "the comparison reuses the collection's origin check",
  ).toHaveLength(1);

  reuseMs = 0;
  renameSync(checkout.origin, `${checkout.origin}-offline`);
  const asked = github.mock.calls.length;
  await pass([cancelled, exact]);
  expect(
    (await keptLandedCiHistory(source.id, home)).landings[exact.receipt]
      ?.observed,
  ).toEqual({ kind: "pending", waitsFor: "read" });
  expect(github.mock.calls.length).toBe(asked);

  renameSync(`${checkout.origin}-offline`, checkout.origin);
  await pass([cancelled, exact]);
  expect(
    (await keptLandedCiHistory(source.id, home)).landings[exact.receipt]
      ?.observed,
  ).toMatchObject({ kind: "build", build: "run/304/1", selection: "exact" });
});
