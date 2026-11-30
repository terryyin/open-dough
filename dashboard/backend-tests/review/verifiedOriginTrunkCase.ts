import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryDescription } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { RevisionMemo } from "../../server/revisionMemo.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { confirmOriginTrunk } from "../../server/originTrunkConfirmation.ts";
import type { ProjectRefresh } from "../../server/projectRefresh.ts";
import { projectOnBoard } from "../../server/verifiedOriginTrunk.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { stubFixtureHome } from "../support/fixtureHome.ts";

export const backlogPath = ".planning/PRODUCT-BACKLOG.md";

export const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();

// The published backlog at origin's trunk.
export const published = (backlog: string) =>
  makeMe.aRepository
    .withRevision("published", { files: { [backlogPath]: backlog } })
    .please();

// Pinned texts of one open, shared with no other.
export const freshPin = () =>
  new PinnedTexts(new RevisionMemo(new RetainedAnswers()));

// A shared check's answer: origin verified `revision` with `backlog`.
export const observedTrunk = (revision: string, backlog: string) => ({
  kind: "observed",
  value: {
    askedAt: expect.any(String) as unknown,
    trunk: {
      kind: "verified",
      revision,
      backlog,
      confirmedAt: expect.any(String) as unknown,
    },
  },
});

// One origin-trunk confirmation projected onto the Board's pinned texts, as
// the shared check does for a Board read.
export async function boardTrunk(
  source: PublishedSource,
  pinned: PinnedTexts,
  signal: AbortSignal,
) {
  return projectOnBoard(
    source,
    pinned,
    await confirmOriginTrunk(source, signal),
  );
}

export async function opened<Name extends string>(
  description: RepositoryDescription<Name>,
  source = makeMe.aPublishedSource.openDough.please(),
) {
  const repository = await materializeRepository(description);
  const home = path.join(repository.fixture, "home");
  mkdirSync(home);
  stubFixtureHome(home, repository.origin);
  const pinned = freshPin();
  const signal = new AbortController().signal;
  onTestFinished(async () => {
    vi.unstubAllEnvs();
    await repository.cleanup();
  });
  return {
    repository,
    home,
    source,
    pinned,
    signal,
    // Publishes `published` first when named, then reads the Board's trunk.
    read: (published?: Name) => {
      if (published !== undefined)
        publishBranch(
          repository.origin,
          source.ref,
          repository.revisions[published],
        );
      return boardTrunk(source, pinned, signal);
    },
  };
}

// Settles once `count` demands have reached the refresh's shared check.
export function demandsJoined(refresh: ProjectRefresh, count: number) {
  const original = refresh.trunks.demand.bind(refresh.trunks);
  let seen = 0;
  return new Promise<void>((joined) => {
    vi.spyOn(refresh.trunks, "demand").mockImplementation((...args) => {
      const demanded = original(...args);
      seen += 1;
      if (seen === count) joined();
      return demanded;
    });
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
  });
}
