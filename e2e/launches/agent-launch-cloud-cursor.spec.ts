import { existsSync } from "node:fs";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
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
import {
  sharedDashboardBuild,
  startDashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  checkoutState,
  gets,
  leaveLocalWork,
  posts,
  saveKey,
  startCursorCloud,
  type CursorCloud,
} from "./cloudCursor.ts";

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
  expect(gets(cursorCloud)).toHaveLength(0);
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
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("cursor");
  const accepting = nextAcceptedAttempt(page);
  await dialog.start();
  const accepted = await accepting;
  expect(await settledOutcome(dashboard, accepted.id)).toMatchObject({
    kind: "failed",
  });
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
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("cursor");
  const accepting = nextAcceptedAttempt(page);
  await dialog.start();
  const accepted = await accepting;
  const outcome = await settledOutcome(dashboard, accepted.id);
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
  expect(gets(cursorCloud)).toEqual([
    expect.objectContaining({
      path: `/v1/agents/${encodeURIComponent(body.agentId)}`,
    }),
  ]);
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
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("cursor");
  const accepting = nextAcceptedAttempt(page);
  await dialog.start();
  const accepted = await accepting;
  const outcome = await settledOutcome(dashboard, accepted.id);
  expect(outcome).toMatchObject({ kind: "launched" });
  const id = (posts(cursorCloud)[0]?.body as { agentId: string }).agentId;
  const address = `https://cursor.com/agents/${id}`;
  const link = selectedStoryLink(page, "Open cloud agent");
  await expect(link).toHaveAttribute("href", address);
  await expect(card).toContainText("cursor/provider-branch");
  await expect(card).toBeVisible();
  const absent = (
    role: "button" | "link",
    name: string | RegExp,
    exact = false,
  ) => page.getByRole(role, exact ? { name, exact: true } : { name });
  await expect(absent("button", "Open terminal")).toHaveCount(0);
  await expect(absent("button", "Stop", true)).toHaveCount(0);
  await expect(absent("link", /pull request|merge/i)).toHaveCount(0);
  await expect(absent("button", /pull request|merge/i)).toHaveCount(0);
  expect(checkoutState(origin.project)).toEqual(before);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
    origin.revision("base"),
  );
  await page.goto("about:blank");
  await dashboard.close();
  const restarted = await startDashboardServer({
    mode: "preview",
    prebuilt: sharedDashboardBuild,
    machine: origin.machine,
    github: dashboard.github,
    projectFolders: ["open-dough"],
    port: Number(new URL(dashboard.baseURL).port),
    extraEnv: { DOUGH_CURSOR_CLOUD_API: cursorCloud.origin },
  });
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
