// Measured builds that were not themselves dashboard landings still need
// local revision order. No completion date can establish this boundary.
// The dispatch offers Review first; a repository retaining more of the
// recorded revisions still supplies the order when Review lacks one. The
// mounted ci-history-mounted-review.spec.ts proves Review's order with the
// checkout absent and origin offline
// (SEED-435#read-published-ci-inputs-from-local-git slice 8).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  parseIntentCiHistoryRead,
  performIntentCiHistoryRead,
} from "../../server/intentCiHistoryRead.ts";
import {
  homeReviewRepository,
  takeOriginOffline,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import {
  futureExcluded,
  keptTiedHistory,
  tiedTrunkRepository,
} from "../support/tiedRetainedHistory.ts";

const source = makeMe.aPublishedSource.openDough.please();
let home = "";

afterEach(() => {
  if (home !== "") rmSync(home, { recursive: true, force: true });
  home = "";
});

// The bare Review repository of `home`, holding origin's trunk through
// `through`.
function reviewHolding(origin: StartOrigin, through: string): string {
  const review = homeReviewRepository(home);
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: review, encoding: "utf8" });
  execFileSync("git", ["init", "--quiet", "--bare", review]);
  git("fetch", "--quiet", origin.origin, `${through}:refs/remotes/origin/main`);
  return review;
}

// The project history read with `repositories` offered for local order.
async function projectHistory(repositories: readonly string[]) {
  const named = parseIntentCiHistoryRead(
    new URLSearchParams({ source: "open-dough", intent: "ci-history" }),
  );
  if (named?.kind !== "intent-ci-history")
    throw new Error("expected intent-ci-history read");
  return performIntentCiHistoryRead(source, named, { home, repositories });
}

test("the local history read orders unrecorded measured revisions and excludes a future proxy from an earlier landing", async () => {
  home = mkdtempSync(path.join(tmpdir(), "ci-prior-build-revision-order-"));
  const origin = await startOrigin(tiedTrunkRepository());
  try {
    await keptTiedHistory(origin, home);
    expect(await projectHistory([origin.project])).toMatchObject(
      futureExcluded(origin.revision("selected")),
    );
  } finally {
    origin.cleanup();
  }
});

test("when Review lacks a recorded build's revision, the repository retaining it still orders the history", async () => {
  home = mkdtempSync(path.join(tmpdir(), "ci-prior-build-revision-order-"));
  const origin = await startOrigin(tiedTrunkRepository());
  try {
    await keptTiedHistory(origin, home);
    // Review synced before the future build's commit.
    const review = reviewHolding(origin, origin.revision("selected"));
    const offline = takeOriginOffline(origin);
    try {
      expect(await projectHistory([review, origin.project])).toMatchObject(
        futureExcluded(origin.revision("selected")),
      );
    } finally {
      offline.restore();
    }
  } finally {
    origin.cleanup();
  }
});
