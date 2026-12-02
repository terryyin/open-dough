// A retained landed CI history whose measured builds tie on every timestamp,
// shared by the retained-order cases
// (../intent/ci-prior-build-revision-order.spec.ts,
// ../intent/ci-history-mounted-review.spec.ts).
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { commonGitDir } from "../../test-support/support/launchLanding.ts";
import { keepLandedCiHistory } from "../../test-support/support/landedCiHistory.ts";
import {
  landedTrunk,
  landedTrunkRepository,
} from "../../test-support/support/landedCiTrunk.ts";
import type { StartOrigin } from "../../test-support/support/startOrigin.ts";

export function tiedTrunkRepository(base?: RepositoryBuilder<string>) {
  return landedTrunkRepository(
    ["prior", "measured-between", "cancelled-before", "selected", "future"].map(
      (title) => ({ title, kind: "code" }),
    ),
    base,
  );
}

// The retained order names only landings. Git supplies the positions of the
// non-landing builds, whose timestamps all tie with the selected build.
export async function keptTiedHistory(origin: StartOrigin, home: string) {
  const trunk = landedTrunk(origin, ["prior", "cancelled-before", "selected"]);
  const builder = makeMe.aLandedCiHistory.inTrunkOrder(
    trunk.landings.map((landing) => landing.revision),
  );
  for (const [title, measured, runId, selection] of [
    ["prior", "measured-between", 1, "later"],
    ["cancelled-before", "future", 2, "later"],
    ["selected", "selected", 3, "exact"],
  ] as const) {
    const facts = trunk.landing(title);
    const revision = trunk.revision(measured);
    const landing = makeMe.aLaunchLanding
      .capturedFrom({ repository: commonGitDir(origin.project) })
      .comparing({ base: trunk.revision("prior"), revision: facts.revision })
      .deliveredAs({ delivery: facts.receipt, receipt: facts.receipt })
      .receivedAt(facts.at)
      .please();
    builder.recording(
      landing,
      `run/${runId}/1`,
      makeMe.aKeptBuild
        .with({
          revision,
          state: "pass",
          runId,
          runAttempt: 1,
          // All wall times and timestamps are identical; they cannot order builds.
          startedAt: "2026-11-05T10:00:00Z",
          completedAt: "2026-11-05T10:01:40Z",
          proof: makeMe.aCiProof
            .forRun({ revision, runId })
            .entries([makeMe.aCiProofEntry.at("tests").counting(1).please()])
            .please(),
        })
        .please(),
      selection,
    );
  }
  await keepLandedCiHistory(home, builder.please());
}

// The selected landing measures exactly; the earlier landing's non-landing
// build counts, and the earlier landing's future build cannot.
export const futureExcluded = (endpoint: string) => ({
  kind: "answered",
  answer: {
    reference: {
      endpoint,
      sampleCount: 1,
      selected: { key: "run/3/1", ms: 100000 },
      evidence: [
        { key: "run/1/1", status: "included", ms: 100000 },
        {
          key: "run/2/1",
          status: "excluded",
          reason: "Measured build is at or after the selected endpoint",
        },
        { key: "run/3/1", status: "selected", ms: 100000 },
      ],
    },
  },
});
