// Pygardon-shaped ignored-only merge for completion-recovery proofs: L merges
// trunk tip T with story-side B; M is an older main ancestor. Diffs from both
// M and B to L are ignored-only, and L itself has no run.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { discoverAttempt } from "./ci-command-adapter-test-fixtures.mjs";
import { publishJson } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { createManagedFixture } from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  repo,
  sessionId,
  targetRef,
} from "./execution-completion-recovery-test-fixtures.mjs";

const mergeLandingDescription = makeMe.aRepository
  .withRevision("base", {
    backlog: null,
    files: { "app.js": "product\n" },
  })
  .withRevision("m", {
    files: { ".planning/m.md": "main-attempt\n" },
  })
  .withRevision("t", {
    files: { "docs/trunk.md": "trunk\n" },
  })
  .withRevision("b0", {
    parents: ["base"],
    files: { ".planning/story-base.md": "story-base\n" },
  })
  .withRevision("b", {
    files: { ".planning/story.md": "story\n" },
  })
  .withRevision("l", {
    parents: ["t", "b"],
    files: {
      ".planning/m.md": "main-attempt\n",
      ".planning/story-base.md": "story-base\n",
      ".planning/story.md": "story\n",
      "docs/trunk.md": "trunk\n",
    },
  })
  .please();

export async function mergeRecoveryFixture(t) {
  const fixture = await createManagedFixture({
    description: mergeLandingDescription,
    platform: ".claude",
    checkout: "integration",
  });
  t.after(fixture.cleanup);
  const { b: shaB, m: shaM, l: shaL } = fixture.revisions;
  const root = fixture.integration;
  const session = { session_id: sessionId };
  const env = { ...fixture.env, CLAUDE_CODE_SESSION_ID: sessionId };
  const recoveryScript = join(
    fixture.skill,
    "scripts/execution-completion-recovery.mjs",
  );

  // Parent B's story attempt succeeded, as did M's older main attempt.
  function releaseParentAttempts() {
    publishJson(fixture.fixture, "release.json", {
      attempts: [
        discoverAttempt({
          runId: "run:b",
          attemptId: "story",
          sha: shaB,
          outcome: "success",
          time: "2026-09-15T12:00:00Z",
        }),
        discoverAttempt({
          runId: "run:m",
          attemptId: "main",
          sha: shaM,
          outcome: "success",
          branch: "main",
          time: "2026-09-14T12:00:00Z",
        }),
      ],
    });
  }

  async function recoverMerge(request = {}) {
    const { recoverExecutionCompletion } = await import(
      pathToFileURL(recoveryScript).href
    );
    const result = await recoverExecutionCompletion({
      workspace: root,
      acceptedSha: shaL,
      targetRef,
      repo,
      host: "claude",
      session,
      env,
      root,
      storage: fixture.storage,
      ...request,
    });
    if (
      result.observation?.directory &&
      result.receipt?.shutdown?.status !== "confirmed"
    ) {
      fixture.stopAtTeardown(result.observation.directory);
    }
    return result;
  }

  return { shaL, releaseParentAttempts, recoverMerge };
}
