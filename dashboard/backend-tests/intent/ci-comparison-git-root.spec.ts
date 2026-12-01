// The CI comparison reads published evidence in Review at the trunk the
// mounted refresh verifies, never from the execution checkout's Git: an
// adapter still needs the checkout to be the project's own Git root, and a
// parent checkout holding the history cannot stand in for an unverified trunk.
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { performIntentCiComparisonRead } from "../../server/intentCiComparisonRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { queuedIdentity } from "../../test-support/support/startOrigin.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";

// Git now walks up from the checkout to its parent's metadata.
async function parentCheckout() {
  const configured = await configuredFixtureProject(
    ordinaryTrunkModeCompletedHistory(),
  );
  const { repository } = configured;
  renameSync(
    path.join(repository.integration, ".git"),
    path.join(repository.fixture, ".git"),
  );
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const comparison = () =>
    performIntentCiComparisonRead(
      knownSource(configured.project.id),
      { kind: "intent-ci-comparison", identity: queuedIdentity },
      new AbortController().signal,
      refresh,
    );
  return { ...configured, comparison };
}

test("an adapter's execution checkout whose Git root is a parent checkout gets no CI comparison", async () => {
  const { repository, comparison } = await parentCheckout();
  const settings = path.join(repository.integration, ".planning");
  mkdirSync(settings, { recursive: true });
  writeFileSync(
    path.join(settings, "open-dough.json"),
    JSON.stringify({ ciAdapter: ["node", "ci-adapter.mjs"] }),
  );

  expect(await comparison()).toMatchObject({
    answer: {
      kind: "unavailable",
      explanation:
        "The execution checkout no longer points to this project's Git root.",
    },
  });
});

test("a parent checkout holding the published history cannot supply it when origin cannot verify the trunk", async () => {
  const { repository, comparison } = await parentCheckout();
  renameSync(repository.origin, `${repository.origin}-away`);

  expect(await comparison()).toMatchObject({
    answer: {
      kind: "unavailable",
      explanation: "The published head of main could not be verified.",
    },
  });
});
