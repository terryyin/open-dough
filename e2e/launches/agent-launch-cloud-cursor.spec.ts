import { existsSync } from "node:fs";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { planHref } from "../../dashboard/test-support/queuedPlanNavigation.ts";
import {
  pressStoryStart,
  selectStory,
  selectedStoryLink,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  keptLaunchRecords,
  launchStoreFile,
} from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test as preparation,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  checkoutState,
  gets,
  leaveLocalWork,
  statusReads,
  posts,
  saveKey,
  startCursorCloud,
  type CursorCloud,
} from "./cloudCursor.ts";
import {
  expectNoTerminalStopOrMerge,
  finishedRefinementLand,
  publishProviderBranch,
  restartCursorDashboard,
  startCursorRefinement,
} from "./cloudCursorLand.ts";

const test = preparation.extend<{ cursorCloud: CursorCloud }>({
  // eslint-disable-next-line no-empty-pattern
  cursorCloud: async ({}, use) => {
    const cloud = await startCursorCloud();
    await use(cloud);
    await cloud.close();
  },
  extraEnv: async ({ cursorCloud }, use) => {
    await use({ DOUGH_CURSOR_CLOUD_API: cursorCloud.origin });
  },
});

test.use({ preparationHost: "codex" });

test.beforeEach(async ({ page, origin, dashboard }) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  saveKey(dashboard.home);
  leaveLocalWork(origin.project);
  await page.goto("/");
});

test("Cloud refinement creates one hosted agent for the pinned revision", async ({
  cursorCloud,
  dashboard,
  origin,
  page,
}) => {
  const before = checkoutState(origin.project);
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("cursor");
  await expect(dialog.dialog).toContainText("one story branch");
  await expect(dialog.dialog).toContainText("Stop before land or wrap-up");
  await expect(dialog.dialog).not.toContainText("merges that branch");
  await dialog.fillDraft("Keep all directions.");
  const accepting = nextAcceptedAttempt(page);
  await dialog.start();
  const accepted = await accepting;
  const outcome = await settledOutcome(dashboard, accepted.id);
  expect(outcome).toMatchObject({ kind: "launched" });
  const created = posts(cursorCloud);
  expect(created).toHaveLength(1);
  const body = created[0]?.body as {
    agentId: string;
    autoCreatePR: boolean;
    workOnCurrentBranch: boolean;
    prompt: { text: string };
    repos: { url: string; startingRef: string }[];
  };
  expect(body.autoCreatePR).toBe(false);
  expect(body.workOnCurrentBranch).toBe(false);
  expect(body.repos).toEqual([
    {
      url: "https://github.com/terryyin/open-dough",
      startingRef: origin.revision("base"),
    },
  ]);
  expect(body.agentId).toMatch(
    /^bc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );
  const instruction = body.prompt.text;
  expect(instruction).toContain(queuedIdentity);
  expect(instruction).toContain(origin.revision("base"));
  expect(instruction).toContain("Story Branch Mode");
  expect(instruction).toContain("Stop before land or wrap-up");
  expect(instruction).toContain("Keep all directions.");
  expect(instruction).not.toContain(origin.project);
  expect(instruction).not.toContain(dashboard.home);
  expect(instruction).not.toMatch(/localhost|127\.0\.0\.1/);
  expect(JSON.stringify(body)).not.toMatch(/localhost|127\.0\.0\.1/);
  expect(statusReads(cursorCloud, body.agentId)).toBe(true);
  expect(keptLaunchRecords(dashboard)).toEqual([
    expect.objectContaining({
      session: expect.objectContaining({
        host: "cursor",
        location: "cloud",
        sessionId: body.agentId,
        url: `https://cursor.com/agents/${body.agentId}`,
      }),
      firstInput: { state: "confirmed", instruction },
    }),
  ]);
  expect(checkoutState(origin.project)).toEqual(before);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
    origin.revision("base"),
  );
});

test("A refused create shows the reason and saves no session", async ({
  cursorCloud,
  dashboard,
  origin,
  page,
}) => {
  cursorCloud.refuseNext();
  const before = checkoutState(origin.project);
  const { card, outcome } = await startCursorRefinement(page, dashboard);
  expect(outcome).toMatchObject({ kind: "failed" });
  await expect(card).toContainText("Repository not connected");
  expect(existsSync(launchStoreFile(dashboard))).toBe(false);
  expect(posts(cursorCloud)).toHaveLength(1);
  expect(gets(cursorCloud)).toHaveLength(0);
  expect(checkoutState(origin.project)).toEqual(before);
});

test("A lost create response retries that id and sends no second prompt", async ({
  cursorCloud,
  dashboard,
  page,
}) => {
  cursorCloud.dropNext();
  const { outcome } = await startCursorRefinement(page, dashboard);
  const created = posts(cursorCloud);
  expect(created).toHaveLength(1);
  const body = created[0]?.body as {
    agentId: string;
    prompt: { text: string };
  };
  expect(outcome).toMatchObject({
    kind: "launched",
    session: { host: "cursor", sessionId: body.agentId },
  });
  expect(gets(cursorCloud).length).toBeGreaterThan(0);
  expect(statusReads(cursorCloud, body.agentId)).toBe(true);
  expect(keptLaunchRecords(dashboard)).toEqual([
    expect.objectContaining({
      session: expect.objectContaining({ sessionId: body.agentId }),
      firstInput: { state: "confirmed", instruction: body.prompt.text },
    }),
  ]);
});

test("A finished cloud agent reopens on its provider branch and trunk stays", async ({
  cursorCloud,
  dashboard,
  origin,
  page,
}) => {
  cursorCloud.finishOn("cursor/provider-branch");
  const before = checkoutState(origin.project);
  const { card, outcome } = await startCursorRefinement(page, dashboard);
  expect(outcome).toMatchObject({ kind: "launched" });
  const id = (posts(cursorCloud)[0]?.body as { agentId: string }).agentId;
  const address = `https://cursor.com/agents/${id}`;
  const link = selectedStoryLink(page, "Open cloud agent");
  await expect(link).toHaveAttribute("href", address);
  await expect(card).toContainText("cursor/provider-branch");
  await expect(card).toBeVisible();
  await expectNoTerminalStopOrMerge(page);
  expect(checkoutState(origin.project)).toEqual(before);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
    origin.revision("base"),
  );
  await page.goto("about:blank");
  await dashboard.close();
  const restarted = await restartCursorDashboard(
    dashboard,
    origin,
    cursorCloud,
  );
  try {
    await page.goto("/");
    await selectStory(card);
    await expect(link).toHaveAttribute("href", address);
    await expect(card).toContainText("cursor/provider-branch");
    await expect(card).toBeVisible();
  } finally {
    await restarted.close();
  }
});

test("A finished refinement lands once through the installed publication", async ({
  cursorCloud,
  dashboard,
  origin,
  page,
}) => {
  const branch = "cursor/finished-refinement";
  const tip = publishProviderBranch(origin.project, branch);
  const seen = await finishedRefinementLand(
    page,
    dashboard,
    origin,
    cursorCloud,
    branch,
  );
  expect(seen.whileRunning).toBe(origin.revision("base"));
  expect(seen.whileDown).toBe(origin.revision("base"));
  expect(seen.publishedTip).toBe(tip);
  expect(seen.targetRef).toBe("refs/heads/main");
  expect(seen.planHref).toBe(
    planHref("terryyin/open-dough", seen.acceptedSha, "slice-plans/A/PLAN.md"),
  );
  expect(seen.preparing).toBe(0);
  expect(seen.badges).toEqual(
    expect.arrayContaining(["Slice planned", "Ready for execution"]),
  );
  expect(seen.mergedPullRequest).toBe(false);
  expect(seen.lands).toHaveLength(1);
  expect(seen.landsAfterAnotherLook).toHaveLength(1);
});
