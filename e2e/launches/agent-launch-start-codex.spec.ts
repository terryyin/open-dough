// Actual card/Taken retry, installed execution-start and formatter, and bare Git
// origin. Native refusal/acceptance answers prove our boundary, not skill use.
import { selectKeptStart } from "../../dashboard/test-support/keptStartJourney.ts";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { expectCodexRetryProgress } from "../../dashboard/test-support/support/codexRetryPage.ts";
import {
  shortRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import {
  test as base,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import { expectExecutionInput } from "../../dashboard/test-support/support/codexStartAssertions.ts";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import {
  changedReviewRevision,
  queuedIdentity,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  openUntilRead,
  passCheckPace,
  reloadUntilRead,
  untilPageRequestsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";

// Story A's seed changed after its readiness review.
const test = base.extend({
  originRepository: async ({ queuedCodexPreviewReady }, use) => {
    await Promise.resolve(queuedCodexPreviewReady);
    await use(
      queuedReadyRepository()
        .withRevision("changed review", changedReviewRevision)
        .please(),
    );
  },
});

test("Codex card start publishes one claim and retries its retained workspace before creating one conversation", async ({
  page,
  dashboard,
  origin,
  codexProtocol,
}) => {
  const native = codexProtocol;
  if (native === undefined) throw new Error("Missing native fixture.");
  const original = (await origin.originGit("rev-parse", "main")).trim();
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: original,
    repository: "terryyin/open-dough",
    follows: true,
  });
  await pausePageClockAt(page, new Date());
  expectServedHomesReach(dashboard.github, published.repository, original);
  await openUntilRead(page);
  const { backlog, taken, readRevision } = parts(page);
  const queued = backlog.getByRole("article", { name: "Story A", exact: true });
  const claimed = taken.getByRole("article", { name: "Story A", exact: true });
  await expect(
    queued.getByText("Ready for execution", { exact: true }),
  ).toBeVisible();
  await expect(
    queued.getByText("Changed since readiness review", { exact: true }),
  ).toBeVisible();
  await expect(queued).not.toContainText("Not assessed as ready");
  await expect(
    queued.getByRole("button", { name: "Start execution" }),
  ).not.toHaveClass(/start-launch-noted/);
  await queued.getByRole("button", { name: "Inspect story" }).click();
  await expect(
    queued.getByRole("region", { name: "Detail for Story A" }),
  ).toContainText("Changed since readiness review");
  await queued.getByRole("button", { name: "Hide detail" }).click();
  await queued.getByRole("button", { name: "Start execution" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Host" }).selectOption("codex");
  await expect(dialog).toHaveAccessibleName("Start execution in Codex");
  await expect(dialog.getByRole("combobox", { name: "Model" })).toHaveValue("");
  await dialog
    .getByRole("textbox", { name: "Instruction (optional)" })
    .fill("Implement the selected slice.");
  native.refuseCreation = true;
  const acceptance = nextAcceptedAttemptId(page);
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  const attemptId = await acceptance;
  await settledOutcome(dashboard, attemptId);
  await untilPageRequestsAnswered(page);
  // The answer follows the Take's real publication and Codex's refusal.
  await expect(claimed.locator(".launch-problem")).toContainText(
    "Codex refused to create a conversation.",
  );
  const [profile] = await origin.takenProfiles();
  expect(profile).toMatchObject({
    identity: queuedIdentity,
    host: "codex",
    mode: "story-branch",
    branch: "codex/story-a",
  });
  expect(profile).not.toHaveProperty("model");
  const workspace = path.join(origin.project, ".worktrees", "story-a");
  await expect(claimed.locator(".launch-problem")).toContainText(
    `Taken by ${String(profile?.["agent"])}; no session started. Workspace ~/git/open-dough/.worktrees/story-a.`,
  );
  const revision = (await origin.originGit("rev-parse", "main")).trim();
  expect(revision).not.toBe(original);
  expect(
    await origin.originGit("show", "main:.planning/PRODUCT-BACKLOG.md"),
  ).toMatch(/## Taken\s+\n- \[Story A\]/);
  expect(
    existsSync(
      path.join(workspace, ".agents/skills/dough-execute-plan/SKILL.md"),
    ),
  ).toBe(true);
  expect(
    existsSync(path.join(workspace, ".claude/skills/dough-execute-plan")),
  ).toBe(false);
  expect(
    execFileSync("git", ["branch", "--show-current"], {
      cwd: workspace,
      encoding: "utf8",
    }).trim(),
  ).toBe("codex/story-a");
  expect(stored(dashboard.home)).toEqual([]);
  expect(native.history).toEqual([]);
  expect(native.calls.filter((call) => call.method === "turn/start")).toEqual(
    [],
  );
  expect(await keptStarts(dashboard)).toEqual([
    {
      host: "codex",
      workflow: "execution",
      source: "open-dough",
      identity: queuedIdentity,
      workspace: "~/git/open-dough/.worktrees/story-a",
      branch: "codex/story-a",
      agent: profile?.["agent"],
    },
  ]);

  expectServedHomesReach(dashboard.github, published.repository, revision);
  // Read the Take here; the final reload still proves persistence.
  await passCheckPace(page);
  await untilPageRequestsAnswered(page);
  await expectSettledPage(page);
  await expect(readRevision).toContainText(shortRevision(revision));
  const keptStart = await selectKeptStart(claimed);
  await expect(keptStart).toHaveAccessibleDescription(
    /Started here, no session yet/,
  );
  await expect(
    claimed.getByRole("button", { name: "Start execution" }),
  ).toHaveCount(0);
  await keptStart.click();
  await expect(dialog).toHaveAccessibleName("Start execution in Codex");
  await expect(dialog).toContainText("Start publishes no second Take");
  await expect(dialog).toContainText(
    "in workspace ~/git/open-dough/.worktrees/story-a",
  );
  await expect(dialog).toContainText(
    "This start requested Codex with Default model.",
  );
  await dialog
    .getByRole("textbox", { name: "Instruction (optional)" })
    .fill("Implement the selected slice.");
  native.refuseCreation = false;
  native.holdCreation = true;
  native.beforeInput = () => {
    expect(stored(dashboard.home)[0]).toMatchObject({
      start: { workspace, publishedSha: revision, changedSinceReview: true },
      firstInput: { state: "uncertain" },
      session: { sessionId: native.threadId, continuation: { workspace } },
    });
  };
  const creating = new Promise<void>((resolve) => {
    native.afterCreation = resolve;
  });
  const retryAcceptance = nextAcceptedAttemptId(page);
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  const retryAttemptId = await retryAcceptance;
  const observer = await expectCodexRetryProgress(
    page,
    claimed,
    dashboard,
    "execution",
    creating,
  );
  delete native.afterCreation;
  native.holdCreation = false;
  native.release();
  await observer.close();
  await settledOutcome(dashboard, retryAttemptId);
  await untilPageRequestsAnswered(page);
  const sessions = claimed.getByRole("list", { name: "Sessions" });
  await expect(sessions).toContainText("Execution started in Codex");
  await expect(sessions).toContainText("First input accepted");
  const [record] = stored(dashboard.home);
  expectExecutionInput(
    record,
    native,
    workspace,
    original,
    revision,
    profile?.["agent"],
    dashboard,
    true,
  );
  expect(native.calls.filter((call) => call.method === "thread/start")).toEqual(
    [
      { method: "thread/start", params: { cwd: workspace } },
      { method: "thread/start", params: { cwd: workspace } },
    ],
  );
  expect(await origin.takenProfiles()).toEqual([profile]);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(revision);
  expect(readdirSync(path.join(origin.project, ".worktrees"))).toEqual([
    "story-a",
  ]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  await expect(
    claimed.getByRole("button", { name: "Start execution" }),
  ).toHaveCount(0);
  await reloadUntilRead(page);
  await expectSettledPage(page);
  await expect(sessions).toContainText("Execution started in Codex");
  await expect(
    claimed.getByRole("button", { name: "Start execution" }),
  ).toHaveCount(0);
  expect(stored(dashboard.home)).toHaveLength(1);
});
