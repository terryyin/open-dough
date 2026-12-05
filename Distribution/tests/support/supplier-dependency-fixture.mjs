// Bare-origin starting input with agreements already written; resolutions use the real CLI.
import { makeMe } from "./makeMe.mjs";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run } from "./product-backlog-fixture.mjs";
import {
  readDependencies,
  updateDependency,
} from "./story-dependencies-fixture.mjs";
import {
  git,
  revParse,
} from "../skills/dough-execute-plan/publication-test-fixtures.mjs";
import { projectOf } from "../skills/dough-execute-plan/workspace-publication-dependency-fixtures.mjs";
import { draftLateStory } from "../skills/dough-execute-plan/workspace-publication-admission-fixtures.mjs";
import {
  queuedReadyRepository,
  storyA as consumer,
  storyB as supplier,
  storyPlanPath,
  withStoryDependencies,
} from "./queued-repository.mjs";
import { materializeRepository } from "./repository-fixture.mjs";
import { splitHref } from "../../src/skills/dough-product-backlog/scripts/product-backlog-identity.mjs";
import { readStoryDependencies } from "../../src/skills/dough-product-backlog/scripts/product-backlog-story-dependencies.mjs";
import { writeRevisionFiles } from "./repository-revision-files.mjs";

export {
  consumer,
  supplier,
  readDependencies,
  updateDependency,
  git,
  run,
  revParse,
};
export const supplierPlan = `.planning/${storyPlanPath(supplier)}`;
export const third = makeMe.aBacklogEntry
  .with({ identity: "THIRD", href: "seeds/third.md", title: "Third" })
  .please();

export function plan(status) {
  return `# Supplier plan\n\n## Ordered slices\n\n### 1. Deliver selected endpoint\n\n**Type:** Behavior\n\n**Status:** ${status}\n\n**Proof:** Endpoint behavior observed.\n`;
}

export function supplierPlanningRevision(status) {
  return {
    files: {
      [`.planning/${third.href}`]: `# ${third.title}\n**Identity:** ${third.identity}\n`,
      [supplierPlan]: plan(status),
    },
  };
}

// Consumer A waits on B and THIRD and its drafted sibling SEED-A#late on B,
// encoded by the product's own dependency writer.
export async function fixture(t) {
  const trunk = await materializeRepository(
    queuedReadyRepository({ queued: [consumer, supplier] }).please(),
  );
  t.after(trunk.cleanup);
  const project = projectOf(trunk);
  const late = draftLateStory(trunk);
  const sibling = { identity: late.identity, href: "seeds/A.md#late" };
  writeRevisionFiles(trunk.integration, supplierPlanningRevision("planned"));
  const home = join(trunk.integration, ".planning/seeds/A.md");
  const waitingOn = (held) =>
    makeMe.aSupplierAgreement
      .with({ supplier: held, state: "waiting" })
      .please();
  writeFileSync(
    home,
    withStoryDependencies(
      withStoryDependencies(readFileSync(home, "utf8"), consumer, [
        waitingOn(supplier),
        waitingOn(third),
      ]),
      sibling,
      [waitingOn(supplier)],
    ),
  );
  return { ...trunk, project, late, sibling, third };
}
export async function publish(fixture, message = "supplier fixture change") {
  await git(fixture.integration, "add", ".planning");
  await git(fixture.integration, "commit", "-m", message);
  await git(fixture.integration, "push", "origin", "main");
  return revParse(fixture.integration, "HEAD");
}
export async function cleanupSupplier(fixture) {
  const completed = await run(fixture.project, [
    "complete",
    "--identity",
    supplier.identity,
  ]);
  assert.equal(completed.code, 0, completed.stderr);
  rmSync(join(fixture.integration, ".planning/seeds/B.md"));
  rmSync(join(fixture.integration, supplierPlan));
  return publish(fixture, "clean completed supplier source and plan");
}
export async function resolveConsumer(
  fixture,
  story,
  evidence,
  accepted,
  overrides = {},
  extra = [],
) {
  const facts = readStoryDependencies(
    readFileSync(
      join(fixture.integration, ".planning", splitHref(story.href).path),
      "utf8",
    ),
    story.href,
  );
  const held = facts.dependencies.find(
    (entry) => entry.supplier.identity === supplier.identity,
  );
  const input = join(fixture.fixture, "resolve-input.json");
  writeFileSync(
    input,
    JSON.stringify({
      ...held,
      state: "satisfied",
      resolution: {
        revision: evidence,
        path: ".planning/seeds/B.md#b",
        summary:
          "Delivered endpoint contract directly proves the unchanged consumer condition.",
      },
      ...overrides,
    }),
  );
  return run(fixture.project, [
    "resolve-dependency",
    "--identity",
    story.identity,
    "--link",
    story.href,
    "--dependency-file",
    input,
    "--expect-dependencies",
    facts.basis,
    "--accepted-revision",
    accepted,
    "--remote",
    "origin",
    "--target",
    "main",
    ...extra,
  ]);
}
export async function discover(fixture) {
  const result = await run(fixture.project, [
    "discover-consumers",
    "--supplier-identity",
    supplier.identity,
  ]);
  assert.equal(result.code, 0, result.stderr);
  return JSON.parse(result.stdout);
}
export const homeBytes = (fixture) =>
  readFileSync(join(fixture.integration, ".planning/seeds/A.md"), "utf8");
