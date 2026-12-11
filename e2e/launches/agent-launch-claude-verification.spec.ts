// A Backlog card's Claude Code launch whose answer did not come within the
// launch wait, settled by Recheck under Startup recovery
// (../../dashboard/server/launchVerification.ts): Claude Code's own session listing is
// read once, and the one session it lists with the launch's name, started in
// its established workspace (not the execution checkout) since the launch
// was accepted and held by no other launch record, is recorded as the
// launch's; a readable listing with none settles
// it as not launched. An unreadable listing, or two such sessions, keep the
// story protected with why. Recheck never launches again; the synthetic
// `claude` (./fixtures/fake-claude) stands in for Claude Code.

import type { Page } from "@playwright/test";
import { realpathSync } from "node:fs";
import path from "node:path";
import { identityB } from "../../Distribution/tests/skills/dough-execute-plan/workspace-publication-fixtures.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { startStore } from "../../dashboard/server/startStore.ts";
import {
  accept,
  attempts,
  identity,
  title,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  recheckOf,
  recheckStartup,
} from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  expect,
  test,
  storyRequest,
  subject,
  uncertainLaunch,
  attemptOf,
} from "../../dashboard/test-support/claudeVerification.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import { keepMoreLaunchRecordsBesideServer } from "../../dashboard/test-support/support/launchStore.ts";
import { stored } from "../../dashboard/test-support/support/codexLaunch.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"], launchWaitEnd: true });
const answerKind = async (response: Promise<{ body: string }>) =>
  (JSON.parse((await response).body) as { kind: string; reason?: string }).kind;

// Keeps a launch record of another story holding the listed
// `sessionId`.
function recordHolding(dashboard: DashboardServer, sessionId: string) {
  return keepMoreLaunchRecordsBesideServer(dashboard, [
    makeMe.aLaunchRecord
      .executing({ identity, title })
      .inClaudeSession({ sessionId })
      .please(),
  ]);
}

// Holds the page's reads of the project's ref asked once a launch is sent,
// each answered by the service at once but reaching the page only after a
// Recheck verification has reached it.
async function holdReadsSinceLaunchUntilVerified(page: Page) {
  let launchSent = false;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/__agent-launch/accept")
      launchSent = true;
  });
  const verified = page
    .waitForResponse("**/__agent-launch/verify", { timeout: 0 })
    .catch(() => undefined);
  await page.route(
    (url) =>
      url.pathname === "/__authenticated-read" &&
      !url.searchParams.has("revision"),
    async (route) => {
      const held = launchSent;
      // Fetched outside the page, so its same-origin mark is restated.
      const response = await route.fetch({
        headers: {
          ...route.request().headers(),
          "sec-fetch-site": "same-origin",
        },
      });
      if (held) await verified;
      await route.fulfill({ response });
    },
  );
}

test("Recheck records the one session the uncertain launch started, and the card lists it with Starts held for the open session", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("launched-hang");
  // The read the uncertain settling asks is still under way when Recheck
  // answers, so the read asked after the launch settled must still follow.
  await holdReadsSinceLaunchUntilVerified(page);
  const { card, start, showPublished, attemptId, name, cwd } =
    await uncertainLaunch(page, dashboard, origin);
  expect(cwd).toBe(
    realpathSync(path.join(origin.project, ".worktrees", "story-b")),
  );
  const starts = startStore("execution", dashboard.home);
  const kept = await starts.kept("open-dough", identityB);
  expect(kept?.start).toBeDefined();
  const [listed] = dashboard.claudeListing();
  // The same name, since the launch was accepted, in the execution checkout.
  dashboard.claudeListsSession({
    name,
    cwd: realpathSync(origin.project),
    startedAt: Date.now(),
  });
  await expect(card).toContainText("Startup needs reconciliation");
  expect(await answerKind(accept(dashboard, storyRequest))).toBe("failed");

  await recheckStartup(page, subject);
  await expect(storyCardSessions(card)).toHaveCount(1);
  await expect(card).not.toContainText("Startup needs reconciliation");
  await expect(start).toHaveCount(0);
  await showPublished();
  await expect(storyCardSessions(card)).toHaveCount(1);
  await expect(await storyInspect(card)).toBeEnabled();
  expect((await attemptOf(dashboard, attemptId)).outcome).toEqual({
    kind: "launched",
    session: { host: "claude", sessionId: listed?.sessionId },
  });
  const records = stored(dashboard.home);
  expect(records).toMatchObject([
    {
      session: { host: "claude", sessionId: listed?.sessionId },
      start: {
        workspace: path.join(origin.project, ".worktrees", "story-b"),
        publishedSha: (await origin.originGit("rev-parse", "main")).trim(),
      },
    },
  ]);
  expect(records[0]?.start).toEqual(kept?.start);
  expect(records[0]?.preparation).toBeUndefined();
  expect(await starts.kept("open-dough", identityB)).toBeUndefined();
  expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
});

test("Recheck finding no session this launch started, among others listed, settles it as not launched and lifts protection", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("hang");
  const { card, start, name, cwd, acceptedAt, attemptId } =
    await uncertainLaunch(page, dashboard, origin, { oneShot: true });
  const now = Date.now();
  // Each is this launch's but for one thing.
  dashboard.claudeListsSession({
    name: `${name} (other)`,
    cwd,
    startedAt: now,
  });
  dashboard.claudeListsSession({ name, cwd: dashboard.home, startedAt: now });
  dashboard.claudeListsSession({ name, cwd, startedAt: acceptedAt - 60_000 });
  await recordHolding(
    dashboard,
    dashboard.claudeListsSession({ name, cwd, startedAt: now }),
  );
  expect(await answerKind(accept(dashboard, storyRequest))).toBe("failed");

  await recheckStartup(page, subject);
  await expect(start).toBeEnabled();
  await expect(card).not.toContainText("Startup needs reconciliation");
  await expect(storyCardSessions(card)).toHaveCount(0);
  expect((await attemptOf(dashboard, attemptId)).outcome).toMatchObject({
    kind: "failed",
    reason: "not-listed",
    explanation: expect.stringContaining(
      "Claude Code lists no session this launch started in ~/git/open-dough/.worktrees/story-b",
    ),
  });
  expect(dashboard.claudeLaunchCalls()).toHaveLength(1);

  // Settled, its story starts afresh.
  expect(await answerKind(accept(dashboard, storyRequest))).toBe("accepted");
});

test("Recheck keeps the story protected, saying why, while the listing cannot be read or names two sessions it could have started", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("launched-hang");
  const { card, name, cwd, attemptId } = await uncertainLaunch(
    page,
    dashboard,
    origin,
  );
  const before = await attemptOf(dashboard, attemptId);
  const recovery = parts(page).startupRecovery;
  const recheck = recheckOf(page, subject);
  const continues = recovery.getByRole("button", {
    name: `Continue execution start of ${subject}`,
  });

  dashboard.claudeListingFails(true);
  await recheck.click();
  await expect(recovery.locator(".launch-problem")).toContainText(
    "Claude Code's session listing could not be read, so whether this launch started its session is still not known.",
  );
  await expect(continues).toBeEnabled();
  await expect(card).toContainText("Startup needs reconciliation");
  expect(await attempts(dashboard)).toEqual([before]);

  dashboard.claudeListingFails(false);
  dashboard.claudeListsSession({ name, cwd, startedAt: Date.now() });
  await recheck.click();
  await expect(recovery.locator(".launch-problem")).toContainText(
    "Claude Code lists 2 sessions this launch could have started in ~/git/open-dough/.worktrees/story-b, so which one it started is not known.",
  );
  await expect(continues).toBeEnabled();
  await expect(card).toContainText("Startup needs reconciliation");
  expect(await attempts(dashboard)).toEqual([before]);
  expect(await answerKind(accept(dashboard, storyRequest))).toBe("failed");
  expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
});
