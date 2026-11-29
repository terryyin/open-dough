// Support for request admission and cancellation cases: a published revision whose
// backlog names twelve seeds, each a different pinned read, GitHub holding
// every seed read until released one at a time (./heldGitHubAnswer.ts), and
// how a test sees how many reads have reached GitHub.

import { expect } from "@playwright/test";
import type { DashboardServer } from "./dashboardServer.ts";
import { everyRepository, publishes } from "./fakeGitHub.ts";
import type { GhRequest } from "./ghRequest.ts";
import { heldInTurn } from "./heldGitHubAnswer.ts";
import { askedSince, verifyPublishedBacklog } from "./sharedReads.ts";
import { describedFiles } from "../describedRevisions.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";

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

export const asked = (revision: string, paths: readonly string[]) =>
  paths.map((path) => `commit-list ${path}@${revision}`);
export const isSeed = (request: GhRequest) =>
  request.kind === "commit-list" && seedPaths.includes(request.path);

// Serves `revision` with its backlog already read, then holds every seed
// read until released one at a time.
export async function servedInTurn(
  server: Pick<DashboardServer, "baseURL" | "origin" | "github">,
) {
  const published = publishedTurns();
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, published.revision);
  const held = heldInTurn(published, isSeed);
  server.github.serve(everyRepository, held.answer);
  return {
    ...held,
    before: server.github.calls.length,
    revision: published.revision,
  };
}

export const arrived = (
  server: DashboardServer,
  before: number,
  count: number,
) =>
  expect
    .poll(() => askedSince(server, before).length, { timeout: 10_000 })
    .toBe(count);
