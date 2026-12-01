// The exact Landed attempt whose retained proof the recovery specs
// collect again (`./landed-ci-scope-proof-recovery*.spec.ts`).
import { onTestFinished, vi } from "vitest";
import { githubApi } from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { ciProofArtifactReader } from "../../server/ciProofArtifact.ts";
import { proofSummaryForEntry } from "../../test-support/support/ciProofArtifacts.ts";
import { archiveOf, listedArtifact } from "../support/ciProofMemory.ts";
import { collectCheckoutLandedCiPass } from "../support/landedCiCheckoutPass.ts";

export const source = makeMe.aPublishedSource.openDough.please();
export const scope = "dashboard/tests";
export const folder = `${scope}/intent`;
export const measuredFile = `${folder}/a.spec.ts`;
export const zeroFile = `${folder}/zero.spec.ts`;
export const otherFile = `${scope}/other/b.spec.ts`;
export const description = makeMe.aRepository
  .withBaseBeforeEveryLaunch()
  .withRevision("revision")
  .please();

export async function anExactAttempt(firstListing: unknown) {
  const checkout = await materializeLocalCheckout(undefined, description, {
    gitTemplates: false,
  });
  const repository = checkout.integration;
  vi.stubEnv("HOME", checkout.fixture);
  onTestFinished(async () => {
    vi.unstubAllEnvs();
    await checkout.cleanup();
  });

  const landing = makeMe.aLaunchLanding
    .capturedFrom({ repository })
    .comparing(checkout.revisions)
    .please();
  const { revision } = landing;
  const run = makeMe.aCiRun
    .with({
      headSha: revision,
      id: 91,
      attempt: 2,
      startedAt: "2026-11-09T00:00:00Z",
      completedAt: "2026-11-09T00:00:01Z",
    })
    .please();
  const subject = makeMe.aCiProofRun
    .with({ runId: 91, runAttempt: 2, revision })
    .please();
  const key = "run/91/2";
  const summary = proofSummaryForEntry(
    {
      repository: source.repository,
      runId: subject.runId,
      attempt: subject.runAttempt,
      revision,
    },
    makeMe.aCiProofEntry
      .at(scope)
      .holding(
        makeMe.aCiProofEvidence
          .inUnit("case")
          .brokenDown(
            { path: measuredFile, passed: 1, durationMs: 1200 },
            { path: zeroFile, passed: 1, durationMs: 0 },
            { path: otherFile, passed: 1, durationMs: 600 },
          )
          .please(),
        makeMe.aCiProofEvidence
          .inUnit("file")
          .brokenDown(
            { path: measuredFile, passed: 1, durationMs: 80 },
            { path: zeroFile, passed: 1, durationMs: 0 },
            { path: otherFile, passed: 1, durationMs: 50 },
          )
          .please(),
      )
      .please(),
  );
  const gh = vi.fn(
    githubApi(({ commit }: { commit?: string }) =>
      commit === revision ? [run] : [],
    ),
  );
  const list = vi
    .fn<(args: readonly string[]) => Promise<unknown>>()
    .mockResolvedValueOnce(firstListing)
    .mockResolvedValue({ artifacts: [listedArtifact(subject, 910)] });
  const archive = vi.fn().mockResolvedValue(archiveOf(summary));
  const openCollector = () => {
    const stopped = new AbortController();
    const artifact = ciProofArtifactReader({ listing: list, archive });
    onTestFinished(() => {
      stopped.abort();
    });
    return {
      close: () => {
        stopped.abort();
      },
      pass: async (receipts: readonly (typeof landing)[]) => {
        await collectCheckoutLandedCiPass({
          source,
          repository,
          receipts,
          stopped: stopped.signal,
          read: {
            providers: { github: gh },
            readArtifact: artifact,
          },
          proofs: { artifact },
        });
      },
    };
  };
  return { landing, key, gh, list, archive, openCollector };
}
