import { stat } from "node:fs/promises";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { ciWorkflowPath } from "../../server/productionQualification.mjs";
import { publishedUpdates } from "../../server/productionUpdates.mjs";

const workflow = `on:
  push:
    paths-ignore:
      - ".planning/**"
      - "docs/**"
`;
const servedUrl = "http://127.0.0.1:4173";

async function watcherChecks(files: Record<string, string>) {
  const repository = await materializeRepository(
    makeMe.aRepository
      .withRevision("served", {
        backlog: null,
        files: { [ciWorkflowPath]: workflow },
      })
      .withRevision("published", { backlog: null, files, fetched: false })
      .please(),
  );
  onTestFinished(repository.cleanup);
  const { integration, origin, revisions } = repository;
  const baseline = { origin, commit: revisions.served };
  const deploymentsRoot = path.join(repository.fixture, "deployments");
  const updates = publishedUpdates({
    developmentRoot: integration,
    baseline,
    inspectionsRoot: path.join(repository.fixture, "inspections"),
    deploymentsRoot,
  });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => {
    log.mockRestore();
    errors.mockRestore();
  });
  return {
    baseline,
    deploymentsRoot,
    errors,
    log,
    revision: revisions.published,
    updates,
  };
}

test("the production watcher skips a range excluded by the published policy even when the local policy would build it", async () => {
  const publishedPolicy = `${workflow}      - "extra/**"\n      - ".github/**"\n`;
  const { baseline, deploymentsRoot, errors, log, revision, updates } =
    await watcherChecks({
      [ciWorkflowPath]: publishedPolicy,
      ".planning/plan.md": "# Plan\n",
      "docs/guide.md": "# Guide\n",
      "extra/guide.md": "# Extra guide\n",
    });
  const { signal } = new AbortController();

  expect(await updates.prepare(servedUrl, signal)).toBeUndefined();
  expect(await updates.prepare(servedUrl, signal)).toBeUndefined();

  expect(log.mock.calls).toEqual([
    [
      `Skipping production update ${revision}: every change since ${baseline.commit} is excluded by its CI push policy.`,
    ],
  ]);
  expect(errors).not.toHaveBeenCalled();
  expect(updates.baseline).toEqual(baseline);
  await expect(stat(deploymentsRoot)).rejects.toHaveProperty("code", "ENOENT");
});

test("the production watcher reports an unsupported published policy on each check and keeps the served baseline without staging", async () => {
  const { baseline, deploymentsRoot, errors, log, revision, updates } =
    await watcherChecks({
      [ciWorkflowPath]: workflow.replace(
        "  push:\n",
        "  push:\n    # generated\n",
      ),
      "app.js": "export const replacement = true;\n",
    });
  const { signal } = new AbortController();

  for (let check = 0; check < 3; check += 1) {
    expect(await updates.prepare(servedUrl, signal)).toBeUndefined();
    expect(updates.baseline).toEqual(baseline);
  }

  const retry = `Production update failed for ${revision}: ${ciWorkflowPath} at ${revision} has an unsupported CI push path policy.\nKeeping ${baseline.commit} at ${servedUrl}; retrying on a later check.`;
  expect(errors.mock.calls).toEqual([[retry], [retry], [retry]]);
  expect(log).not.toHaveBeenCalled();
  await expect(stat(deploymentsRoot)).rejects.toHaveProperty("code", "ENOENT");
});
