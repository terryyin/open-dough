// The actual collector repairs legacy bounds at their retained attempt while
// a newer rerun is listed; local history reads never acquire that evidence.
import { expect, onTestFinished, test, vi } from "vitest";
import {
  apiRun,
  githubApi,
} from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
import { unverifiedAttemptTiming } from "../../src/ciAttemptTiming.ts";
import { attemptStartEvidence } from "./landedCiAttemptStartData.ts";
import { collectCheckoutLandedCiPass } from "../support/landedCiCheckoutPass.ts";

const source = makeMe.aPublishedSource.openDough.please();
const description = makeMe.aRepository
  .withBaseBeforeEveryLaunch()
  .withRevision("original")
  .withRevision("newer")
  .please();

for (const bounds of ["available", "unavailable"] as const) {
  test(`collection uses attempt start for new evidence; legacy original bounds ${bounds} are repaired or explained without selecting a faster rerun`, async () => {
    const checkout = await materializeLocalCheckout(undefined, description, {
      gitTemplates: false,
    });
    const repository = checkout.integration;
    const { original: originalRevision, newer: newerRevision } =
      checkout.revisions;
    const stopped = new AbortController();
    vi.stubEnv("HOME", checkout.fixture);
    onTestFinished(async () => {
      stopped.abort();
      vi.unstubAllEnvs();
      await checkout.cleanup();
    });

    const { originalLanding, newerLanding, original, rerun, latest, history } =
      attemptStartEvidence(repository, checkout.revisions);
    await updateProjectHistory(source.id, () => history);

    expect(
      await performIntentCiHistoryRead(source, {
        kind: "intent-ci-history",
        gapReasons: "timing-basis",
      }),
    ).toMatchObject({
      kind: "answered",
      answer: {
        entries: [
          {
            kind: "gap",
            reason: "timing-basis",
            build: { runId: 41, runAttempt: 1 },
          },
          {
            kind: "point",
            runId: 42,
            startedAt: latest.startedAt,
            completedAt: latest.completedAt,
          },
        ],
      },
    });

    const github = vi.fn(
      githubApi(
        (request: {
          kind: string;
          runId?: number;
          attempt?: number;
          commit?: string;
        }) => {
          if (
            request.kind === "attempt" &&
            request.runId === 41 &&
            request.attempt === 1
          ) {
            if (bounds === "unavailable")
              throw new Error("Original attempt bounds unavailable");
            return apiRun(original);
          }
          if (request.kind === "runs") {
            if (request.commit === originalRevision) return [rerun];
            if (request.commit === newerRevision) return [latest];
            return [];
          }
          if (request.kind === "run") {
            if (request.runId === 41) return rerun;
            if (request.runId === 42) return latest;
          }
          throw new Error(`Unexpected GitHub request ${request.kind}`);
        },
      ),
    );
    const artifact = vi.fn();

    await collectCheckoutLandedCiPass({
      source,
      repository,
      receipts: [originalLanding, newerLanding],
      stopped: stopped.signal,
      read: {
        providers: { github },
        readArtifact: artifact,
      },
      proofs: { artifact },
    });

    const kept = await keptLandedCiHistory(source.id);
    expect(kept.builds["run/41/1"]).toMatchObject(
      bounds === "available"
        ? {
            runId: 41,
            runAttempt: 1,
            startedAt: original.startedAt,
            completedAt: original.completedAt,
            timingBasis: "attempt-start",
          }
        : {
            runId: 41,
            runAttempt: 1,
            startedAt: original.createdAt,
            completedAt: original.completedAt,
          },
    );
    if (bounds === "unavailable")
      expect(kept.builds["run/41/1"]?.timingBasis).toBeUndefined();
    expect(kept.builds["run/42/1"]).toMatchObject({
      runId: 42,
      startedAt: latest.startedAt,
    });
    expect(JSON.stringify(github.mock.calls)).toContain("/runs/41/attempts/1");

    expect(
      await performIntentCiHistoryRead(source, {
        kind: "intent-ci-history",
        gapReasons: "timing-basis",
      }),
    ).toMatchObject({
      kind: "answered",
      answer: {
        entries: [
          bounds === "available"
            ? {
                kind: "point",
                runId: 41,
                runAttempt: 1,
                startedAt: original.startedAt,
                completedAt: original.completedAt,
              }
            : {
                kind: "gap",
                reason: "timing-basis",
                build: { runId: 41, runAttempt: 1 },
              },
          {
            kind: "point",
            runId: 42,
            startedAt: latest.startedAt,
            completedAt: latest.completedAt,
          },
        ],
        reference: {
          sampleCount: bounds === "available" ? 1 : 0,
          selected: { key: "run/42/1", ms: 120000 },
          evidence: [
            bounds === "available"
              ? { key: "run/41/1", status: "included", ms: 120000 }
              : {
                  key: "run/41/1",
                  status: "excluded",
                  reason: unverifiedAttemptTiming,
                },
            { key: "run/42/1", status: "selected", ms: 120000 },
          ],
        },
      },
    });

    // One representative restart: reopening the retained document asks CI nothing.
    const asked = github.mock.calls.length;
    expect(
      await performIntentCiHistoryRead(source, {
        kind: "intent-ci-history",
        gapReasons: "timing-basis",
      }),
    ).toMatchObject({
      kind: "answered",
      answer: {
        entries: [
          bounds === "available"
            ? {
                kind: "point",
                runId: 41,
                runAttempt: 1,
                startedAt: original.startedAt,
              }
            : {
                kind: "gap",
                reason: "timing-basis",
                build: { runId: 41, runAttempt: 1 },
              },
          { kind: "point", runId: 42, startedAt: latest.startedAt },
        ],
      },
    });
    expect(github.mock.calls.length).toBe(asked);
    expect(artifact).not.toHaveBeenCalled();
  });
}
