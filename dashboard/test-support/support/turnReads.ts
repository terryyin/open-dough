// Support for request admission and cancellation cases: a published revision whose
// backlog names twelve seeds, each a different pinned read, GitHub holding
// every seed read until released one at a time (./heldGitHubAnswer.ts), and
// how a test sees how many reads have reached GitHub.

import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import {
  agentIdentity,
  agentNames,
} from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import type { DashboardServer } from "./dashboardServer.ts";
import { everyRepository, publishes } from "./fakeGitHub.ts";
import type { GhRequest } from "./ghRequest.ts";
import { heldInTurn } from "./heldGitHubAnswer.ts";
import { askedSince, verifyPublishedBacklog } from "./sharedReads.ts";
import { describedFiles, describedRevisions } from "../describedRevisions.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { profileAdditionRead } from "./sharedAllocationReads.ts";

// How many reads one dashboard process has under way at GitHub at most.
export const turns = 8;

// Twelve seeds the backlog names, so each is a different pinned read.
export const seedPaths = Array.from(
  Array(12).keys(),
  (index) => `.planning/seeds/SEED-turn-${String(index + 1)}.md`,
);
// Each seed queued as "Turn N", with a heading of its own path.
const turnsDescribed = makeMe.aRepository
  .withRevision("published", {
    backlog: {
      queued: seedPaths.map((path, index) =>
        makeMe.aBacklogEntry
          .with({
            identity: `SEED-turn-${String(index + 1)}#turn`,
            title: `Turn ${String(index + 1)}`,
            href: `${path.replace(".planning/", "")}#turn`,
          })
          .please(),
      ),
    },
    files: Object.fromEntries(seedPaths.map((path) => [path, `# ${path}\n`])),
  })
  .please();
export const publishedTurns = () =>
  publishes({
    files: describedFiles(turnsDescribed),
    committed: Object.fromEntries(
      seedPaths.map((path) => [path, new Date("2026-10-01T08:00:00Z")]),
    ),
  });

export const isSeed = (request: GhRequest) =>
  request.kind === "commit-list" && seedPaths.includes(request.path);

const turnAgents = agentNames.slice(0, 12);
const allocationHistory = turnAgents
  .reduce<RepositoryBuilder<string>>(
    (history, name) =>
      history.withRevision(name, {
        agentProfiles: [makeMe.anAgentProfile.preparing({ name }).please()],
      }),
    makeMe.aRepository,
  )
  .withRevision("allocations")
  .please();

// Each listed profile comes from its own addition on the admitted trunk.
export async function publishedAllocationTurns() {
  const repository = await materializeRepository(allocationHistory);
  const { revisions, trunkSha: revision } = repository;
  const at = describedRevisions(allocationHistory, revisions).allocations;
  assert.ok(at);
  const published = publishes(at, { origin: repository.origin, revision });
  const allocations = turnAgents.map((name) => {
    const sha = revisions[name];
    assert.ok(sha);
    return {
      sha,
      query: profileAdditionRead(
        revision,
        `.planning/${agentIdentity(name).path}`,
      ),
    };
  });
  const shas = new Set(allocations.map(({ sha }) => sha));
  return {
    allocations,
    cleanup: repository.cleanup,
    matches: (request: GhRequest) =>
      request.kind === "commit" && shas.has(request.sha),
    published,
    revision,
  };
}

export function allocationTurn(
  fixture: Awaited<ReturnType<typeof publishedAllocationTurns>>,
  index: number,
) {
  const allocation = fixture.allocations[index];
  assert.ok(allocation);
  return allocation;
}

export async function servedAllocationTurns(
  server: Pick<DashboardServer, "baseURL" | "origin" | "github">,
  fixture: Awaited<ReturnType<typeof publishedAllocationTurns>>,
) {
  server.github.serve(everyRepository, fixture.published);
  await verifyPublishedBacklog(server, fixture.revision);
  const held = heldInTurn(fixture.published, fixture.matches);
  server.github.serve(everyRepository, held.answer);
  return { ...held, before: server.github.calls.length };
}

export const arrived = (
  server: DashboardServer,
  before: number,
  count: number,
) =>
  expect
    .poll(() => askedSince(server, before).length, { timeout: 10_000 })
    .toBe(count);
