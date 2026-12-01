import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { appendConfiguredProject } from "../../server/projectConfiguration.ts";
import { authenticatedReadEndpoint } from "../../src/authenticatedReadRules.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { queuedIdentity } from "../../test-support/support/queuedStories.ts";
import {
  keepingOrigin,
  publishes,
} from "../../test-support/support/publishedRepository.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import { trunkCi } from "../../test-support/support/trunkCiAnswers.ts";

test("Actions CI reports the owner's wait and still serves kept status", async () => {
  const checkout = await materializeRepository(
    ordinaryTrunkModeCompletedHistory(),
  );
  try {
    const boundary = await startInProcessAuthenticatedRead();
    try {
      const project = makeMe.aConfiguredProject
        .with({
          id: "ci-wait",
          label: "CI wait",
          repository: "example/ci-wait",
          localPath: checkout.integration,
        })
        .please();
      appendConfiguredProject(project);
      const read = async (query: string) => {
        const answer = await rawRequest({
          url: `${boundary.origin}${authenticatedReadEndpoint}?source=${project.id}&${query}`,
          headers: { Origin: boundary.origin },
        });
        return {
          status: answer.status,
          body: JSON.parse(answer.body) as unknown,
        };
      };

      // The completed history's trunk is published at its origin; CI judges
      // the trunk's first parent.
      const published = publishes(
        {},
        { origin: checkout.origin, revision: checkout.trunkSha },
      );
      const judged = git(
        checkout.integration,
        "rev-parse",
        `${checkout.trunkSha}^`,
      );
      const runId = 41;
      const attempt = 1;
      const run = makeMe.aCiRun
        .with({
          headSha: judged,
          databaseId: runId,
          attempt,
          conclusion: "success",
        })
        .please();
      const proof = `intent=ci-proof&run=${runId}&attempt=${attempt}&revision=${judged}`;
      const status = "intent=ci-status";
      const comparison = `intent=ci-comparison&identity=${encodeURIComponent(queuedIdentity)}`;
      const ci = trunkCi(() => [run]);
      boundary.github.serve(
        project.repository,
        keepingOrigin(
          async (call) =>
            (await ci(call)) ??
            (call.request.kind.startsWith("actions-")
              ? httpErrorAnswer(403, "Artifact access refused")
              : published(call)),
          published,
        ),
      );
      expect(await read(status)).toMatchObject({
        status: 200,
        body: { state: "pass", revision: judged, freshness: "fresh" },
      });
      const forbiddenProof = await read(proof);
      expect(forbiddenProof).toMatchObject({
        status: 200,
        body: { proof: { kind: "unavailable", reason: "unreadable" } },
      });
      expect(forbiddenProof.body).not.toHaveProperty("retryAfterSeconds");

      const waitSeconds = 120;
      boundary.github.serve(project.repository, () =>
        Promise.resolve(
          rateLimitedAnswer(429, { "Retry-After": String(waitSeconds) }),
        ),
      );
      const beforeLimit = boundary.github.calls.length;
      expect(await read(proof)).toMatchObject({
        status: 502,
        body: { retryAfterSeconds: waitSeconds },
      });
      expect(boundary.github.calls).toHaveLength(beforeLimit + 1);

      const [heldStatus, heldProof, heldComparison, keptStatus] =
        await Promise.all([
          read(status),
          read(proof),
          read(comparison),
          read(`${status}&kept=1`),
        ]);
      for (const held of [heldStatus, heldProof, heldComparison]) {
        expect(held.status).toBe(502);
        if (
          typeof held.body !== "object" ||
          held.body === null ||
          !("retryAfterSeconds" in held.body)
        ) {
          throw new Error("Expected a retry time");
        }
        expect(held.body).toHaveProperty("error");
        expect("error" in held.body && held.body.error).toContain(
          "GitHub directed a wait",
        );
        expect(Number.isInteger(held.body.retryAfterSeconds)).toBe(true);
        expect(held.body.retryAfterSeconds).toBeGreaterThan(0);
        expect(held.body.retryAfterSeconds).toBeLessThanOrEqual(waitSeconds);
      }
      expect(keptStatus).toMatchObject({
        status: 200,
        body: { state: "pass", revision: judged, freshness: "kept" },
      });
      expect(boundary.github.calls).toHaveLength(beforeLimit + 1);
    } finally {
      await boundary.close();
    }
  } finally {
    await checkout.cleanup();
  }
});
