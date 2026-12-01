// The legacy original attempt, its faster rerun and the newer landing's
// build the attempt-start spec (`./landed-ci-attempt-start.spec.ts`) collects,
// with the landed CI history that kept them before attempt starts existed.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";

export function attemptStartEvidence(
  repository: string,
  {
    base,
    original: originalRevision,
    newer: newerRevision,
  }: { base: string; original: string; newer: string },
) {
  const originalLanding = makeMe.aLaunchLanding
    .capturedFrom({ repository })
    .comparing({ base, revision: originalRevision })
    .deliveredAs({
      delivery: "legacy",
      receipt: "41000000-0000-4000-8000-000000000001",
    })
    .receivedAt("2026-11-05T09:00:00.000Z")
    .please();
  const newerLanding = makeMe.aLaunchLanding
    .capturedFrom({ repository })
    .comparing({ base: originalRevision, revision: newerRevision })
    .deliveredAs({
      delivery: "41000000-0000-4000-8000-000000000002",
      receipt: "41000000-0000-4000-8000-000000000002",
    })
    .receivedAt("2026-11-05T12:00:00.000Z")
    .please();
  const original = makeMe.aCiRun
    .with({
      id: 41,
      attempt: 1,
      headSha: originalRevision,
      createdAt: "2026-11-05T10:00:00Z",
      startedAt: "2026-11-05T10:01:00Z",
      completedAt: "2026-11-05T10:03:00Z",
    })
    .please();
  const rerun = makeMe.aCiRun
    .with({
      id: 41,
      attempt: 2,
      headSha: originalRevision,
      createdAt: "2026-11-05T10:00:00Z",
      startedAt: "2026-11-05T11:00:00Z",
      completedAt: "2026-11-05T11:00:10Z",
    })
    .please();
  const latest = makeMe.aCiRun
    .with({
      id: 42,
      attempt: 1,
      headSha: newerRevision,
      createdAt: "2026-11-05T12:00:00Z",
      startedAt: "2026-11-05T12:02:00Z",
      completedAt: "2026-11-05T12:04:00Z",
    })
    .please();
  const proof = makeMe.aCiProof
    .forRun({ revision: originalRevision, runId: 41 })
    .entries([makeMe.aCiProofEntry.at("tests").counting(1).please()])
    .please();
  const latestProof = makeMe.aCiProof
    .forRun({ revision: newerRevision, runId: 42 })
    .entries([makeMe.aCiProofEntry.at("tests").counting(1).please()])
    .please();
  const history = makeMe.aLandedCiHistory
    .inTrunkOrder([originalRevision, newerRevision])
    .recording(
      originalLanding,
      "run/41/1",
      makeMe.aKeptBuild
        .with({
          revision: originalRevision,
          state: "pass",
          runId: 41,
          runAttempt: 1,
          runUrl: "https://ci.invalid/runs/41",
          startedAt: original.createdAt,
          completedAt: original.completedAt,
          timingBasis: undefined,
          proof,
        })
        .please(),
    )
    .recording(
      newerLanding,
      "run/42/1",
      makeMe.aKeptBuild
        .with({
          revision: newerRevision,
          state: "pass",
          runId: 42,
          runAttempt: 1,
          runUrl: "https://ci.invalid/runs/42",
          startedAt: latest.startedAt,
          completedAt: latest.completedAt,
          proof: latestProof,
        })
        .please(),
    )
    .please();
  return { originalLanding, newerLanding, original, rerun, latest, history };
}
