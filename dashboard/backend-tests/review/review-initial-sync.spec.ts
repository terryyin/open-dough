import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { fixtureRepository, stubFixtureHome } from "../support/fixtureHome.ts";
import { ReviewInitialSync } from "../../server/reviewInitialSync.ts";
import { admitReviewInitialSync } from "../../server/reviewInitialSyncBoundary.ts";
import {
  appendConfiguredProject,
  configuredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "../support/heldUploadPack.ts";
import { reviewInitialSyncEndpoint } from "../../src/reviewInitialSync.ts";

const configuredTrunk = "release";
const otherRef = "topic";
const localOrigin = "http://127.0.0.1:4173";
const ownerSignal = () => new AbortController().signal;
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

async function coldReview() {
  const repository = await materializeRepository(
    makeMe.aRepository
      .withTrunkBranch(configuredTrunk)
      .withRevision("story", { files: { "review.txt": "published\n" } })
      .please(),
  );
  const home = path.join(repository.fixture, "home");
  mkdirSync(home);
  stubFixtureHome(home, repository.origin);
  const unmount = mountProjectConfiguration("development");
  const source = makeMe.aConfiguredProject
    .with({
      id: "review-project",
      label: "Review project",
      repository: fixtureRepository,
      ref: configuredTrunk,
      localPath: path.join(repository.fixture, "absent-checkout"),
    })
    .please();
  appendConfiguredProject(source);
  git(
    repository.origin,
    "update-ref",
    `refs/heads/${otherRef}`,
    repository.trunkSha,
  );
  const directory = reviewRepositoryPath(source);
  const refresh = new ProjectRefresh();
  const sync = new ReviewInitialSync(refresh);
  onTestFinished(async () => {
    await sync.close();
    await refresh.close();
    unmount();
    vi.unstubAllEnvs();
    await repository.cleanup();
  });
  const answer = (
    method: "POST" | "GET",
    signal: AbortSignal = ownerSignal(),
    id = source.id,
  ) => {
    const url = new URL(reviewInitialSyncEndpoint, localOrigin);
    url.searchParams.set("source", id);
    const request = admitReviewInitialSync({ method, url }, configuredProject);
    return sync.answer(request, signal);
  };
  return { source, directory, answer, repository, refresh };
}

// The Board and initial sync share one held check: its probe passes, and
// its transfer is held until released.
test("initial sync joins the Board's check and stays running when its callers and a Board reader leave", async () => {
  const { answer, directory, repository, source, refresh } = await coldReview();
  const origin = heldUploadPack(
    repository.fixture,
    directory,
    repository.origin,
  );
  const first = new AbortController();
  const second = new AbortController();
  const reader = new AbortController();
  const board = refresh.trunks.demand(source, refresh.pinned, reader.signal);
  await readUntilClosed(origin.heldFifo);
  const started = answer("POST", first.signal);
  const joined = answer("POST", second.signal);
  first.abort();
  second.abort();
  reader.abort();
  await expect(board).resolves.toEqual({ kind: "departed" });
  expect(started).toEqual({ kind: "running" });
  expect(joined).toEqual(started);
  expect(answer("GET")).toEqual({ kind: "running" });

  await signalFifo(origin.releaseFifo, true);
  await expect
    .poll(() => answer("GET"), { timeout: 3_000 })
    .toEqual({ kind: "ready", revision: repository.trunkSha });
  expect(origin.calls()).toBe(2);
  expect(
    git(directory, "show", `refs/open-dough/board/${source.ref}:review.txt`),
  ).toBe("published");
  await expect(boardConfirmation(directory, source.ref)).resolves.toMatchObject(
    {
      revision: repository.trunkSha,
    },
  );
  expect(git(directory, "for-each-ref", "refs/remotes/origin")).toBe("");
});

test("an unknown project is refused before a start can reach its Review repository", async () => {
  const { answer, directory } = await coldReview();

  expect(() => answer("POST", ownerSignal(), "unknown")).toThrow(
    "Unknown catalog source.",
  );

  expect(answer("GET")).toEqual({ kind: "idle" });
  expect(existsSync(directory)).toBe(false);
});
