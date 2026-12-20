// Starting a queued story's refinement in Claude Code's cloud from the Board.
// How each other ending of the client is read is in
// ../../dashboard/backend-tests/launches/cloud-claude-submission.spec.ts.
import { existsSync } from "node:fs";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  hostedSession,
  hostedSessionUrl,
} from "../../dashboard/test-support/support/claudeCloudClient.ts";
import {
  keptLaunchRecords,
  launchStoreFile,
} from "../../dashboard/test-support/support/launchStore.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  claudeCloudSubmissions,
  claudeSubmissionFolder,
  expect,
  test,
  trustSubmissionFolder,
  typedIntoClaude,
} from "./cloudClaude.ts";
import { completedStart } from "./cloudCodex.ts";
import { hostedAgent } from "./cloudHostedStart.ts";
import {
  captureSubmission,
  leaveUnpublishedWork,
  publishedContent,
  unpackedBundle,
} from "./cloudSubmission.ts";

test("Claude Code cloud refinement starts once from the published project and prepares the story there", async ({
  dashboard,
  page,
  origin,
}) => {
  await test.step("Given I trust the submission folder", () => {
    trustSubmissionFolder(dashboard.home);
  });
  const pin =
    await test.step("And I hold work the published revision lacks", () => {
      leaveUnpublishedWork(origin);
      captureSubmission(dashboard.home);
      return origin.revision("base");
    });
  const { card, dialog } =
    await test.step("When I choose Claude Code cloud for Story A's refinement", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      const dialog = await (
        await pressStoryStart(card, "refinement")
      ).chooseCloud("claude");
      return { card, dialog };
    });
  await test.step("Then the dialog says where the session opens and what Start publishes", async () => {
    await expect(dialog.dialog).toContainText(
      "Claude Code cloud uses a hosted checkout and default settings. The session opens on claude.ai.",
    );
    await expect(dialog.dialog).toContainText(
      "Start authorizes Claude Code cloud to publish Preparing, the refinement and its release to origin.",
    );
  });
  const attempt = await test.step("When I start it", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then one hosted session is launched with no local publication", async () => {
    expect(attempt.publication).toEqual({ kind: "none" });
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "launched",
      session: { host: "claude", sessionId: hostedSession },
    });
  });
  const { args, cwd } = await test.step("And Claude Code ran once", () => {
    const calls = claudeCloudSubmissions(dashboard.home);
    if (!calls[0] || calls.length !== 1)
      throw new Error(`Expected one submission, saw ${calls.length}`);
    return calls[0];
  });
  const prompt =
    await test.step("And it was given the instruction alone", () => {
      expect(args).toEqual(["--cloud", expect.any(String)]);
      expect(typedIntoClaude(dashboard.home)).toBe("");
      return args[1] ?? "";
    });
  await test.step("And the instruction carries the skill, story, pin and hosted start", () => {
    expect(prompt).toMatch(
      new RegExp(`^/dough-story-refinement ${queuedIdentity}\\n`),
    );
    expect(prompt).toContain(`origin/main is exactly ${pin}`);
    expect(prompt).toMatch(/--hosted-start '\{/);
  });
  await test.step("And it names nothing on this machine and no settings", () => {
    expect(prompt).not.toContain(origin.machine);
    expect(prompt).not.toMatch(/localhost|127\.0\.0\.1|effort|model/i);
  });
  await test.step("And it ran in the project's submission folder", () => {
    expect(cwd).toBe(claudeSubmissionFolder(dashboard.home));
  });
  await test.step("And that folder held the published revision only", () => {
    const bundle = unpackedBundle(dashboard.home);
    expect(bundle.refs).toEqual([
      `refs/heads/main ${pin}`,
      `refs/remotes/origin/main ${pin}`,
    ]);
    expect(bundle.content(pin)).toEqual(publishedContent(origin, pin));
  });
  await test.step("And that folder is gone", async () => {
    await expect
      .poll(() => existsSync(claudeSubmissionFolder(dashboard.home)))
      .toBe(false);
  });
  await test.step("And this machine keeps the one session with its address", () => {
    expect(keptLaunchRecords(dashboard)).toMatchObject([
      {
        session: {
          host: "claude",
          location: "cloud",
          sessionId: hostedSession,
          url: hostedSessionUrl,
        },
        request: { identity: queuedIdentity },
        firstInput: { state: "confirmed", instruction: prompt },
      },
    ]);
  });
  await test.step("And it started no local assignment or reporter", () => {
    expect(existsSync(path.join(origin.project, ".worktrees"))).toBe(false);
    expect(
      existsSync(path.join(dashboard.home, ".open-dough/dashboard/reporting")),
    ).toBe(false);
  });
  await test.step("And Story A shows a Claude Code cloud session", async () => {
    await expect(storyCardSessions(card)).toContainText("Claude Code cloud");
  });
  await test.step("And it says the session is hosted and where to reply", async () => {
    const entry = storyCardSessions(card);
    await expect(entry).toContainText("Hosted session");
    await expect(entry).toContainText("Read and reply on claude.ai");
  });
  await test.step("And it offers no terminal", async () => {
    await expect(page.getByRole("button", { name: /terminal/i })).toHaveCount(
      0,
    );
  });
  await test.step("And the hosted session announces the preparation on that revision", async () => {
    await expect.poll(() => completedStart(dashboard.home)).toBeDefined();
    expect(completedStart(dashboard.home)).toMatchObject({
      ok: true,
      requestedRevision: pin,
      observedRevision: pin,
    });
  });
  await test.step("And that is the one assignment published", async () => {
    expect((await origin.originGit("rev-parse", "main^")).trim()).toBe(pin);
    await hostedAgent(origin);
  });
  await test.step("When I reload, then Story A is Preparing", async () => {
    await page.reload();
    await expect(credit(card).activity).toHaveText("Preparing");
  });
});

// How a refinement started in Claude Code cloud from `card` settled.
async function startedInCloud(
  page: Page,
  dashboard: Parameters<typeof settledOutcome>[0],
  card: Locator,
) {
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("claude");
  const accepted = nextAcceptedAttempt(page);
  await dialog.start();
  return settledOutcome(dashboard, (await accepted).id);
}

test("A folder Claude Code does not trust yet stops the start until I trust it", async ({
  dashboard,
  page,
}) => {
  const card =
    await test.step("Given Story A is queued and I trust no folder yet", () =>
      storyCard(parts(page).backlog, "Story A"));
  await test.step("When I start its refinement in Claude Code cloud", async () => {
    expect(await startedInCloud(page, dashboard, card)).toMatchObject({
      kind: "failed",
      reason: "folder-not-trusted",
    });
  });
  await test.step("Then the card says nothing was submitted and what to run", async () => {
    await expect(card).toContainText("nothing was submitted");
    await expect(card).toContainText(/cd '.*\/checkout' && claude/);
    await expect(card).toContainText("Yes, I trust this folder");
  });
  await test.step("And no session was kept and nothing was typed for me", () => {
    expect(existsSync(launchStoreFile(dashboard))).toBe(false);
    expect(typedIntoClaude(dashboard.home)).toBe("");
  });
  await test.step("And the folder is there to be trusted", () => {
    const folder = claudeSubmissionFolder(dashboard.home);
    expect(existsSync(path.join(folder, ".git"))).toBe(true);
  });
  await test.step("When I trust it and start again", async () => {
    trustSubmissionFolder(dashboard.home);
    expect(await startedInCloud(page, dashboard, card)).toMatchObject({
      kind: "launched",
    });
  });
  await test.step("Then the one hosted session appears", async () => {
    await expect(storyCardSessions(card)).toContainText("Hosted session");
    expect(keptLaunchRecords(dashboard)).toHaveLength(1);
  });
  await test.step("And the folder is gone", async () => {
    await expect
      .poll(() => existsSync(claudeSubmissionFolder(dashboard.home)))
      .toBe(false);
  });
  await test.step("And the hosted turn finishes its start", async () => {
    // The hosted turn works in this machine's home until its start ends.
    await expect.poll(() => completedStart(dashboard.home)).toBeDefined();
  });
});
