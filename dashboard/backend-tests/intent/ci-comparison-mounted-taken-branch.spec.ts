// Intent's Taken Story Branch CI comparison at the mounted authenticated
// read, with the claimed branch outside the Board's watch (the backlog no
// longer lists the story as Taken) and the execution checkout gone. The
// comparison asks the shared refresh for the recorded branch, reads the claim
// parent and branch head from the answering snapshot in Review, follows a
// moved branch, re-reads a claim changed before the answering check and
// tells a confirmed deletion from an unreadable branch
// (SEED-435#read-published-ci-inputs-from-local-git slice 7).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  homeReviewRepository,
  renameExecutionCheckout,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { wall } from "../../test-support/support/storyCiComparisonFixture.ts";
import { publishTakenComparedStoryBranch } from "../../test-support/support/storyCiComparisonTakenFixture.ts";
import { observedRerunJobs } from "../../test-support/support/storyCiObservedJobs.ts";
import { fixtureCommitter } from "../../test-support/support/publishedOrigin.ts";
import {
  commitAllAs,
  pull,
  push,
} from "../../test-support/support/storyReviewTrunkCommits.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "../support/heldUploadPack.ts";

const backlog = ".planning/PRODUCT-BACKLOG.md";

// A Taken Story Branch story whose backlog no longer lists it as Taken, so
// the Board does not watch its branch; another clone publishes trunk edits.
function offWatchTakenBranch(
  setup: { readonly identity: string },
  origin: { readonly machine: string; readonly origin: string },
  dashboard: DashboardServer,
) {
  const trunk = path.join(origin.machine, "trunk-editor");
  git(origin.machine, "clone", "--quiet", origin.origin, trunk);
  git(trunk, "config", "user.name", fixtureCommitter.name);
  git(trunk, "config", "user.email", fixtureCommitter.email);
  const publishEdit = (file: string, edit: (text: string) => string) => {
    pull(trunk);
    const at = path.join(trunk, file);
    writeFileSync(at, edit(readFileSync(at, "utf8")));
    commitAllAs(trunk, `edit ${file}`);
    push(trunk);
  };
  publishEdit(backlog, (text) =>
    text
      .split("\n")
      .filter((line) => !line.includes(setup.identity))
      .join("\n"),
  );
  const profile =
    git(trunk, "ls-files")
      .split("\n")
      .find((file) => /yui/i.test(path.basename(file))) ?? "";
  // The claim is the commit that published the agent's profile.
  const claim = git(
    trunk,
    "log",
    "--diff-filter=A",
    "--format=%H",
    "--",
    profile,
  );
  const read = async (query: string) => {
    const answer = await readAt(dashboard, query);
    expect(answer.status, answer.body).toBe(200);
    return JSON.parse(answer.body) as unknown;
  };
  const identity = encodeURIComponent(setup.identity);
  return {
    trunk,
    claimParent: git(trunk, "rev-parse", `${claim}^`),
    renameClaimedBranch: (from: string, to: string) => {
      publishEdit(profile, (text) => text.replaceAll(from, to));
    },
    read,
    compare: (range = "") =>
      read(`&intent=ci-comparison&identity=${identity}${range}`),
  };
}

// The mounted server over the published Take and branch commit, its Actions
// serving the branch's first attempts at the fake provider, the claimed
// branch off the Board's watch and the execution checkout gone.
let origin: StartOrigin;
let dashboard: DashboardServer;
let setup: Awaited<ReturnType<typeof publishTakenComparedStoryBranch>>;
let taken: ReturnType<typeof offWatchTakenBranch>;

beforeEach(async ({ onTestFinished }) => {
  origin = await startOrigin(queuedReadyRepository().please());
  onTestFinished(() => {
    origin.cleanup();
  });
  dashboard = await startDashboardServer({
    ...developmentBoundary,
    machine: origin.machine,
    projectFolders: ["open-dough"],
  });
  onTestFinished(() => dashboard.close());
  setup = await publishTakenComparedStoryBranch(dashboard.github, origin);
  taken = offWatchTakenBranch(setup, origin, dashboard);
  const moved = renameExecutionCheckout(origin);
  onTestFinished(() => {
    moved.restore();
  });
});

test("a Taken Story Branch comparison outside the Board's watch reads its claim and branch head from one answering snapshot", async () => {
  const { claimParent, read, compare } = taken;
  const pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
  // The comparison joins the Board's check, which does not cover the
  // branch, then asks one further check with the branch required.
  const [, compared] = await Promise.all([read("&fresh=1"), compare()]);
  expect(compared).toMatchObject({
    kind: "comparison",
    phase: "taken",
    mode: "story-branch",
    storyStart: claimParent,
    baseline: { kind: "build", revision: setup.baseline, runId: 101 },
    branch: {
      kind: "build",
      revision: setup.branchTip,
      selection: "exact",
      runId: 102,
    },
  });
  // Two checks, each an advertisement and a transfer into Review; the
  // absent checkout fetches nothing.
  expect(pack.calls()).toBe(4);
});

test("a selected range of a Taken Story Branch outside the Board's watch ends at the required branch head", async () => {
  const { compare } = taken;
  expect(
    await compare(`&start=${setup.baseline}&end=${setup.branchTip}`),
  ).toMatchObject({
    kind: "selection",
    phase: "taken",
    range: { start: setup.baseline, end: setup.branchTip },
    selection: { kind: "build", revision: setup.branchTip, runId: 102 },
  });
});

describe("once the branch moves to a rerun build", () => {
  let nextTip: string;
  beforeEach(() => {
    const { trunk } = taken;
    git(trunk, "fetch", "--quiet", "origin", setup.branch);
    git(trunk, "checkout", "--quiet", "-B", "story", "FETCH_HEAD");
    git(trunk, "commit", "--quiet", "--allow-empty", "-m", "advance");
    git(trunk, "push", "--quiet", "origin", `HEAD:refs/heads/${setup.branch}`);
    nextTip = git(trunk, "rev-parse", "HEAD");
    git(trunk, "checkout", "--quiet", "main");
    const [start, end] = ["2026-11-06T10:05:19Z", "2026-11-06T10:10:38Z"];
    const rerun = { ...wall(nextTip, 103, start, end), attempt: 2 };
    setup.serveRuns({ ...setup.initialRuns, [nextTip]: [rerun] });
    setup.serveJobs({ "103/2": observedRerunJobs });
  });

  test("a moved Story Branch outside the Board's watch is compared at its newly covered head", async () => {
    await taken.read("&fresh=1");
    expect(await taken.compare()).toMatchObject({
      phase: "taken",
      storyStart: taken.claimParent,
      branch: {
        kind: "build",
        revision: nextTip,
        selection: "exact",
        runId: 103,
        runAttempt: 2,
      },
    });
  });
});

describe("once the branch is deleted from origin", () => {
  beforeEach(() => {
    git(origin.origin, "update-ref", "-d", `refs/heads/${setup.branch}`);
  });

  test("a confirmed deletion of a Story Branch outside the Board's watch is told from an unreadable branch", async () => {
    await taken.read("&fresh=1");
    expect(await taken.compare()).toMatchObject({
      kind: "unavailable",
      explanation: `The recorded story branch ${setup.branch} is no longer published on origin.`,
    });
  });
});

test("a claim changed before the required-branch check is read at that check's trunk, never paired with the earlier claim's branch", async ({
  onTestFinished,
}) => {
  const { read, compare, renameClaimedBranch } = taken;
  // Holds the required-branch check's advertisement: the third upload-pack,
  // after the shared check's advertisement and transfer.
  const pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: 2 },
  );
  const held = readUntilClosed(pack.heldFifo);
  const compared = compare();
  const board = read("&fresh=1");
  onTestFinished(async () => {
    await signalFifo(pack.releaseFifo, false);
    await Promise.allSettled([compared, board]);
  });

  // The claim names another branch while the required-branch check is held.
  await expect(held).resolves.toBe("held\n");
  renameClaimedBranch(setup.branch, "codex/renamed-story");
  await signalFifo(pack.releaseFifo, true);

  // The renamed claim's uncovered branch reads as unverified: the answering
  // check covered only the former branch the earlier claim named.
  expect(await compared).toMatchObject({
    kind: "unavailable",
    explanation:
      "The published head of the recorded story branch codex/renamed-story could not be verified.",
  });
  await board;
});
