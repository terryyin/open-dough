// Shared support for ../../backend-tests/observation/authenticated-read-shared-requests.spec.ts,
// ../../backend-tests/observation/authenticated-read-shared-waiters.spec.ts,
// and ../../backend-tests/observation/authenticated-read-shared-failures.spec.ts: a published
// revision whose backlog names two seeds and two story-branch profiles, the
// boundary reads a test sends, and how a test sends reads that coincide on
// one held GitHub answer and observes the questions that reached GitHub.

import assert from "node:assert/strict";
import type { DashboardServer } from "./dashboardServer.ts";
import {
  everyRepository,
  hangs,
  publishes,
  type RepositoryAnswerer,
} from "./fakeGitHub.ts";
import type { GhRequest } from "./ghRequest.ts";
import { answeringFirst, holdingAnswer } from "./heldGitHubAnswer.ts";
import { rawRequest, type RawResponse } from "./rawHttp.ts";
import { waitUntil } from "./waitUntil.ts";
import { headsAnswer, type OriginAnswer } from "../originAnswers.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  describedFiles,
  describedRevision,
  withBacklogFallback,
} from "../describedRevisions.ts";

export const sharedSeedPath = ".planning/seeds/SEED-shared.md";
export const otherSeedPath = ".planning/seeds/SEED-other.md";
const sharedSeedText = "# Shared\n\n**Identity:** SEED-shared#one\n";
const otherSeedText = "# Other\n\n**Identity:** SEED-other#two\n";

// The query reading the shared seed pinned to `revision`.
export const sharedSeedRead = (revision: string) =>
  `&revision=${revision}&path=${encodeURIComponent(sharedSeedPath)}`;

export const commitTimeRead = (revision: string, path = sharedSeedPath) =>
  `&revision=${revision}&path=${encodeURIComponent(path)}&committed=last`;

export const isSharedCommitTime = (request: GhRequest) =>
  request.kind === "commit-list" && request.path === sharedSeedPath;

export const sharedSeedCommittedAt = "2026-10-01T08:00:00.000Z";
export const otherSeedCommittedAt = "2026-10-02T08:00:00.000Z";

// The story branches the profiles record, and the head each names.
const heads: Readonly<Record<string, string>> = {
  "story/one": "e1".repeat(20),
  "story/two": "e2".repeat(20),
};

const story = (title: string, identity: string, href: string) =>
  makeMe.aBacklogEntry.with({ title, identity, href }).please();
const onBranch = (name: string, identity: string, branch: string) =>
  makeMe.anAgentProfile
    .executing({ name, identity, mode: "story-branch", branch })
    .please();

export const sharedReadsFacts = () => ({
  backlog: {
    taken: [
      story("One", "SEED-shared#one", "seeds/SEED-shared.md#one"),
      story("Two", "SEED-other#two", "seeds/SEED-other.md#two"),
    ],
  },
  files: {
    [sharedSeedPath]: sharedSeedText,
    [otherSeedPath]: otherSeedText,
  },
  agentProfiles: [
    onBranch("Yui", "SEED-shared#one", "story/one"),
    onBranch("Akiho", "SEED-other#two", "story/two"),
  ],
});

// `revision` as every repository's ref and trunk head names it, with the
// story branches' heads listed beside it.
export function sharedReadsPublished(revision: string): RepositoryAnswerer {
  const at = describedRevision(
    makeMe.aRepository.withRevision("shared", sharedReadsFacts()).please(),
    revision,
  );
  const published = publishes({
    ...withBacklogFallback(at),
    committed: { [sharedSeedPath]: new Date("2026-10-01T08:00:00Z") },
  });
  return (call) =>
    call.request.kind === "matching-refs"
      ? Promise.resolve(headsAnswer({ main: revision, ...heads }))
      : published(call);
}

export function sharedCommitTimesPublished(
  files: Readonly<Record<string, string>> = {},
  committed: Readonly<Record<string, Date>> = {},
) {
  const facts = sharedReadsFacts();
  return publishes({
    files: describedFiles({ ...facts, files: { ...facts.files, ...files } }),
    committed: {
      [sharedSeedPath]: new Date(sharedSeedCommittedAt),
      [otherSeedPath]: new Date(otherSeedCommittedAt),
      ...committed,
    },
  });
}

// Opens the Board through the production check so subsequent reads can use
// the verified backlog for this revision.
export async function verifyPublishedBacklog(
  server: BoundaryAt,
  revision: string,
  source = "open-dough",
): Promise<void> {
  const answer = await readAt(server, { source, query: "&fresh=1" });
  assert.equal(answer.status, 200, answer.body);
  const observed = JSON.parse(answer.body) as { revision?: unknown };
  assert.equal(observed.revision, revision);
}

// Opens a Board, then holds one or more GitHub answers at its verified pin.
export async function servedHolding(
  server: BoundaryAt,
  isHeld: (request: GhRequest) => boolean,
  firstHeld?: OriginAnswer,
  published = sharedCommitTimesPublished(),
): Promise<{
  readonly release: () => void;
  readonly before: number;
  readonly revision: string;
}> {
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, published.revision);
  const held = holdingAnswer(
    firstHeld === undefined
      ? published
      : answeringFirst(published, isHeld, firstHeld),
    isHeld,
  );
  server.github.serve(everyRepository, held.answer);
  return {
    release: held.release,
    before: server.github.calls.length,
    revision: published.revision,
  };
}

export async function stalledCommitTime(server: BoundaryAt) {
  const published = sharedCommitTimesPublished();
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, published.revision);
  server.github.serve(everyRepository, hangs);
  return commitTimeRead(published.revision);
}

// A boundary over real HTTP, launched or in process, and its fake GitHub.
type BoundaryAt = Pick<DashboardServer, "baseURL" | "origin" | "github">;

// A read of `source` (by default open-dough) with `query` appended.
export type SharedRead =
  string | { readonly source: string; readonly query: string };

// The boundary address of `read` on the server at `baseURL`.
export function readUrl(baseURL: string, read: SharedRead): string {
  const { source, query } =
    typeof read === "string" ? { source: "open-dough", query: read } : read;
  return `${baseURL}/__authenticated-read?source=${source}${query}`;
}

export function readAt(
  server: Pick<DashboardServer, "baseURL" | "origin">,
  read: SharedRead,
): Promise<RawResponse> {
  return rawRequest({
    url: readUrl(server.baseURL, read),
    headers: { Origin: server.origin },
  });
}

// A request the boundary refuses before asking GitHub. Once it is answered,
// every request sent before it waits on its `gh` call.
export async function refusedMarker(server: BoundaryAt): Promise<void> {
  assert.equal((await readAt(server, "&revision=main")).status, 400);
}

function described(request: GhRequest): string {
  if (request.kind === "ref") {
    return `ref ${request.ref}`;
  }
  return "path" in request && "revision" in request
    ? `${request.kind} ${request.path}@${request.revision}`
    : request.kind;
}

// The questions that reached GitHub since call `before`, in arrival order,
// each named by repository when `withRepository` says so.
export function askedSince(
  server: Pick<DashboardServer, "github">,
  before: number,
  withRepository = false,
): string[] {
  return server.github.calls
    .slice(before)
    .map(({ request }) =>
      withRepository && "repository" in request
        ? `${request.repository} ${described(request)}`
        : described(request),
    );
}

// Sends `reads` while GitHub's answer is held, then the marker, and releases
// only once it is answered: the reads coincide on what is held. `whileHeld`
// is what reached GitHub since `before` once `heldCount` questions had.
export async function answeredTogether(
  server: BoundaryAt,
  {
    release,
    before,
  }: { readonly release: () => void; readonly before: number },
  reads: readonly SharedRead[],
  heldCount: number,
): Promise<{
  readonly answers: readonly RawResponse[];
  readonly whileHeld: readonly string[];
}> {
  const answers = reads.map((read) => readAt(server, read));
  await refusedMarker(server);
  const held = await waitUntil(
    () => askedSince(server, before).length >= heldCount,
    { timeoutMs: 5_000 },
  );
  assert.ok(held, `Fewer than ${heldCount} questions reached GitHub`);
  const whileHeld = askedSince(server, before);
  release();
  return { answers: await Promise.all(answers), whileHeld };
}
