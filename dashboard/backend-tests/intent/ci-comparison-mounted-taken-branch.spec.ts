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
import { expect, test } from "../../test-support/support/preparationPage.ts";
import {
  homeReviewRepository,
  renameExecutionCheckout,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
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
  dashboard: { readonly baseURL: string; readonly origin: string },
): {
  readonly trunk: string;
  readonly claimParent: string;
  readonly renameClaimedBranch: (from: string, to: string) => void;
  readonly read: (query: string) => Promise<unknown>;
  readonly compare: (range?: string) => Promise<unknown>;
} {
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

test("a Taken Story Branch comparison outside the Board's watch reads its claim and branch head from one answering snapshot", async ({
  page,
  origin,
  dashboard,
}) => {
  const setup = await publishTakenComparedStoryBranch(page, origin);
  const { trunk, claimParent, read, compare } = offWatchTakenBranch(
    setup,
    origin,
    dashboard,
  );
  const moved = renameExecutionCheckout(origin);
  const pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );

  await test.step("the default and selected ranges use the claim parent and the required branch head", async () => {
    const before = pack.calls();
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
    expect(pack.calls() - before).toBe(4);
    expect(
      await compare(`&start=${setup.baseline}&end=${setup.branchTip}`),
    ).toMatchObject({
      kind: "selection",
      phase: "taken",
      range: { start: setup.baseline, end: setup.branchTip },
      selection: { kind: "build", revision: setup.branchTip, runId: 102 },
    });
  });

  await test.step("a moved branch is compared at its newly covered head", async () => {
    git(trunk, "fetch", "--quiet", "origin", setup.branch);
    git(trunk, "checkout", "--quiet", "-B", "story", "FETCH_HEAD");
    git(
      trunk,
      "commit",
      "--quiet",
      "--allow-empty",
      "-m",
      "advance the story branch",
    );
    git(trunk, "push", "--quiet", "origin", `HEAD:refs/heads/${setup.branch}`);
    const nextTip = git(trunk, "rev-parse", "HEAD");
    git(trunk, "checkout", "--quiet", "main");
    setup.serveRuns({
      ...setup.initialRuns,
      [nextTip]: [
        {
          ...wall(nextTip, 103, "2026-11-06T10:05:19Z", "2026-11-06T10:10:38Z"),
          attempt: 2,
        },
      ],
    });
    setup.serveJobs({ "103/2": observedRerunJobs });
    await read("&fresh=1");
    expect(await compare()).toMatchObject({
      phase: "taken",
      storyStart: claimParent,
      branch: {
        kind: "build",
        revision: nextTip,
        selection: "exact",
        runId: 103,
        runAttempt: 2,
      },
    });
  });

  await test.step("a confirmed deletion is told from an unreadable branch", async () => {
    git(origin.origin, "update-ref", "-d", `refs/heads/${setup.branch}`);
    await read("&fresh=1");
    expect(await compare()).toMatchObject({
      kind: "unavailable",
      explanation: `The recorded story branch ${setup.branch} is no longer published on origin.`,
    });
  });
  moved.restore();
});

test("a claim changed before the required-branch check is read at that check's trunk, never paired with the earlier claim's branch", async ({
  page,
  origin,
  dashboard,
}) => {
  const setup = await publishTakenComparedStoryBranch(page, origin);
  const { read, compare, renameClaimedBranch } = offWatchTakenBranch(
    setup,
    origin,
    dashboard,
  );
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
  try {
    await test.step("the claim names another branch while the required-branch check is held", async () => {
      await expect(held).resolves.toBe("held\n");
      renameClaimedBranch(setup.branch, "codex/renamed-story");
      await signalFifo(pack.releaseFifo, true);
    });
    await test.step("the renamed claim's uncovered branch reads as unverified", async () => {
      // The answering check covered the former branch only; the claim it
      // carries names another branch, which it did not cover.
      expect(await compared).toMatchObject({
        kind: "unavailable",
        explanation:
          "The published head of the recorded story branch codex/renamed-story could not be verified.",
      });
      await board;
    });
  } finally {
    await signalFifo(pack.releaseFifo, false);
    await Promise.allSettled([compared, board]);
  }
});
