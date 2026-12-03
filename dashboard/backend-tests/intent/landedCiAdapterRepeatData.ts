import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { CiProofEntry } from "../../src/ciProof.ts";
import type { LaunchLanding } from "../../src/launchLanding.ts";
import { buildKeyOf } from "../../src/landedCiBuildKey.ts";
import { source } from "./landedCiRepeatTestData.ts";

export type Attempt = ReturnType<
  ReturnType<typeof makeMe.aCiAdapterAttempt.with>["please"]
>;
export type RepeatChanges = Partial<Attempt> & {
  without?: readonly ("startedAt" | "completedAt")[];
};

const pushCheck = {
  branch: source.ref,
  check: "all-checks",
  context: "push",
} as const;

export function recordedAdapterLanding(repository: string) {
  return makeMe.aLaunchLanding
    .capturedFrom({ repository, identity: storyA.identity })
    .comparing({ base: "a".repeat(40), revision: "b".repeat(40) })
    .receivedAt("2026-11-10T06:00:00Z")
    .please();
}

export function eligibleAdapterFollowUp(landing: LaunchLanding) {
  return makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      identity: landing.identity,
      revision: landing.revision,
      target: landing.target,
      receipts: [landing.receipt],
      eligible: true,
      capture: landing,
    })
    .please();
}

export function adapterProofSummary(
  attempt: Pick<Attempt, "attemptId" | "sha">,
  entries: readonly CiProofEntry[] = [
    makeMe.aCiProofEntry
      .at("tests")
      .holding(
        makeMe.aCiProofEvidence
          .inUnit("case")
          .counting(1000, 0, 3)
          .inParts(1)
          .please(),
      )
      .please(),
  ],
) {
  return makeMe.aCiProofSummary
    .inRepository(source.repository)
    .ofAdapterAttempt({
      attemptId: String(attempt.attemptId),
      revision: attempt.sha,
    })
    .withEntries(...entries)
    .please();
}

export function originalAdapterAttempt(
  landing: LaunchLanding,
  attemptId: string | number,
) {
  return makeMe.aCiAdapterAttempt
    .passed({
      ...pushCheck,
      runId: "pipeline/original",
      attemptId,
      sha: landing.revision,
      startedAt: "2026-11-10T06:00:00Z",
      completedAt: "2026-11-10T06:01:45Z",
      url: "https://ci.invalid/original",
    })
    .please();
}

export function keptAdapterBuild(
  attempt: Pick<
    Attempt,
    "sha" | "runId" | "attemptId" | "startedAt" | "completedAt"
  >,
  entries?: readonly CiProofEntry[],
) {
  return makeMe.aKeptBuild
    .with({
      revision: attempt.sha,
      state: "pass",
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      adapterAttempt: { runId: attempt.runId, attemptId: attempt.attemptId },
      proof: {
        kind: "summary",
        summary: adapterProofSummary(attempt, entries),
      },
    })
    .please();
}

export function adapterPredecessors(landing: LaunchLanding) {
  const history = makeMe.aLandedCiHistory;
  const attempts = [0, 1, 2, 3, 4].map((index) => {
    const sha = (index + 1).toString(16).padStart(40, "0");
    const attempt = makeMe.aCiAdapterAttempt
      .passed({
        ...pushCheck,
        runId: `pipeline/prior-${index}`,
        attemptId: `attempt:prior-${index}`,
        sha,
        startedAt: `2026-11-10T0${index}:00:00Z`,
        completedAt: `2026-11-10T0${index}:01:40Z`,
      })
      .please();
    const prior = makeMe.aLaunchLanding
      .comparing({ base: landing.base, revision: sha })
      .deliveredAs({
        delivery: landing.delivery,
        receipt: `bbbbbbbb-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      })
      .receivedAt(attempt.completedAt)
      .please();
    const build = keptAdapterBuild(attempt);
    history.recording(prior, buildKeyOf(build), build);
    return attempt;
  });
  return {
    attempts,
    history: history.inTrunkOrder([
      ...attempts.map(({ sha }) => sha),
      landing.revision,
    ]),
  };
}

export function repeatAdapterAttempt(
  accepted: Pick<Attempt, "runId" | "attemptId" | "sha">,
  seconds?: number,
  { without = [], ...changes }: RepeatChanges = {},
) {
  const facts: Attempt = {
    ...accepted,
    ...pushCheck,
    outcome: seconds === undefined ? "pending" : "success",
    url: "https://ci.invalid/repeat",
    ...(seconds === undefined
      ? {}
      : {
          startedAt: "2026-11-10T07:00:00Z",
          completedAt: new Date(
            Date.parse("2026-11-10T07:00:00Z") + seconds * 1000,
          ).toISOString(),
        }),
    ...changes,
  };
  if (without.includes("startedAt")) delete facts.startedAt;
  if (without.includes("completedAt")) delete facts.completedAt;
  return makeMe.aCiAdapterAttempt.with(facts).please();
}
