import { execFileSync } from "node:child_process";
import { renameSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  ReviewInitialSync,
  type ReviewInitialSyncRequest,
} from "../../server/reviewInitialSync.ts";
import { admitReviewInitialSync } from "../../server/reviewInitialSyncBoundary.ts";
import { configuredProject } from "../../server/projectConfiguration.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { reviewInitialSyncEndpoint } from "../../src/reviewInitialSync.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";
import {
  gatedGit,
  inactivityClock,
  waitForGit,
} from "../support/gatedGitFetch.ts";

const inactivityMs = 200;
const scaledFormerDeadlineMs = 500;
const receive = "Receiving objects:   5% (1/20)";

async function coldSync() {
  const { repository, project } = await configuredFixtureProject(
    makeMe.aRepository
      .withRevision("published", {
        files: { "change.txt": "published contents\n" },
      })
      .please(),
    (fixture) => path.join(fixture.fixture, "absent-checkout"),
  );
  const sync = new ReviewInitialSync(inactivityMs);
  onTestFinished(() => sync.close());
  const ask = (operation: ReviewInitialSyncRequest["operation"]) => {
    const url = new URL(reviewInitialSyncEndpoint, "http://127.0.0.1:4173");
    url.searchParams.set("source", project.id);
    if (operation === "retry") url.searchParams.set("retry", "true");
    const method = operation === "status" ? "GET" : "POST";
    return sync.answer(
      admitReviewInitialSync({ method, url }, configuredProject),
      new AbortController().signal,
    );
  };
  return { repository, project, sync, ask };
}

test("Git advances beyond the former per-open deadline and verifies the fetched target", async () => {
  const { ask, project, repository } = await coldSync();
  const git = gatedGit(repository.fixture);
  const timerStarts = inactivityClock(inactivityMs);
  const progress = [
    `${receive}, 256.00 KiB | 12.00 MiB/s`,
    `${receive}, 1.00 MiB | 12.00 MiB/s`,
    `${receive}, 1.50 MiB | 12.00 MiB/s`,
    "Resolving deltas: 50% (1/2)",
  ];
  const stepMs = 150;

  expect(ask("start")).toEqual({ kind: "running" });
  await waitForGit(git.pids).toHaveLength(1);
  for (const [index, report] of progress.entries()) {
    vi.advanceTimersByTime(stepMs);
    git.send(report);
    // The rearm is the transport receipt, so virtual time progresses only
    // after the real Git stderr event reaches its production reader.
    await waitForGit(timerStarts).toBe(index + 2);
  }
  expect(stepMs * progress.length).toBeGreaterThan(scaledFormerDeadlineMs);
  expect(ask("status")).toEqual({ kind: "running" });
  git.send("fetch");

  await waitForGit(() => ask("status")).toEqual({
    kind: "ready",
    revision: repository.trunkSha,
  });
  const shown = execFileSync(
    "git",
    ["show", `refs/remotes/origin/${project.ref}:change.txt`],
    {
      cwd: reviewRepositoryPath(project),
      encoding: "utf8",
    },
  );
  expect(shown).toBe("published contents\n");
});

test("unchanged counters and diagnostic traffic cannot keep Git alive, and retry joins after close", async () => {
  const { ask, repository } = await coldSync();
  const git = gatedGit(repository.fixture);
  const timerStarts = inactivityClock(inactivityMs);

  ask("start");
  await waitForGit(git.pids).toHaveLength(1);
  const [stalled] = git.pids();
  if (stalled === undefined)
    throw new Error("Expected the stalled Git process");
  git.send(`${receive}, 1.00 MiB | 12.00 MiB/s`);
  await waitForGit(timerStarts).toBe(2);
  vi.advanceTimersByTime(inactivityMs - 1);
  git.send(`${receive}, 1.00 MiB | 10.00 MiB/s`);
  git.send("flood");
  await waitForGit(git.events).toContain("sent flood");
  expect(timerStarts()).toBe(2);
  expect(ask("status")).toEqual({ kind: "running" });

  vi.advanceTimersByTime(1);
  const failure = {
    kind: "failed",
    problem: "Initial sync stalled: Git made no progress for 0.2 seconds.",
  };
  await waitForGit(() => ask("status")).toEqual(failure);
  expect(() => process.kill(stalled, 0)).toThrow("ESRCH");
  expect(ask("start")).toEqual(failure);
  expect(git.pids()).toEqual([stalled]);

  expect(ask("retry")).toEqual({ kind: "running" });
  expect(ask("retry")).toEqual({ kind: "running" });
  await waitForGit(git.pids).toHaveLength(2);
  git.send("fetch");
  await waitForGit(() => ask("status")).toEqual({
    kind: "ready",
    revision: repository.trunkSha,
  });
  expect(git.pids()).toHaveLength(2);
});

test("origin refusal stays visible on reopen until an explicit retry succeeds", async () => {
  const { ask, repository } = await coldSync();
  inactivityClock(inactivityMs);
  const away = `${repository.origin}-away`;
  renameSync(repository.origin, away);
  try {
    ask("start");
    const failure = {
      kind: "failed",
      problem: "fatal: Could not read from remote repository.",
    };
    await waitForGit(() => ask("status")).toEqual(failure);
    expect(ask("start")).toEqual(failure);
  } finally {
    renameSync(away, repository.origin);
  }
  expect(ask("retry")).toEqual({ kind: "running" });
  await waitForGit(() => ask("status")).toEqual({
    kind: "ready",
    revision: repository.trunkSha,
  });
});

test("server shutdown clears the active Git attempt and its transport process group", async () => {
  const { ask, repository, sync } = await coldSync();
  const git = gatedGit(repository.fixture);
  inactivityClock(inactivityMs);

  ask("start");
  await waitForGit(git.pids).toHaveLength(1);
  const [pid] = git.pids();
  if (pid === undefined) throw new Error("Expected the running Git process");
  git.send("hold-child");
  await waitForGit(git.events).toContainEqual(expect.stringMatching(/^child /));
  await sync.close();

  expect(() => process.kill(pid, 0)).toThrow("ESRCH");
  expect(() => ask("retry")).toThrow();
});
