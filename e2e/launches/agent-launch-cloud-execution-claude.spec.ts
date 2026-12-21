// A story executed in Claude Code cloud on the same terms as Codex Cloud
// (./agent-launch-cloud-execution-return.spec.ts): one Take, work and closure
// on its story branch, then the hosted wrap-up's merge into main. Its session
// opens on claude.ai, answered by ./hostedSessionPage.ts. That cloud leaves the
// merged branch on origin, and this dashboard deletes it.
import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import type { Page } from "@playwright/test";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  selectStory,
  selectedStoryLink,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { hostedSessionUrl } from "../../dashboard/test-support/support/claudeCloudClient.ts";
import {
  queuedIdentity,
  repositoryDeciding,
  storyAPlanDeciding,
} from "../../dashboard/test-support/support/queuedStories.ts";
import {
  claudeCloudSubmissions,
  expect,
  test,
  trustSubmissionFolder,
} from "./cloudClaude.ts";
import { hostedDelivery, mainOf } from "./cloudHostedDelivery.ts";
import { hostedBranch, hostedStartReceipt } from "./cloudHostedStart.ts";
import {
  followToHostedSession,
  openOnWebName,
  serveClaudeSite,
} from "./hostedSessionPage.ts";

test.use({
  originRepository: repositoryDeciding("This plan uses Story Branch Mode."),
});

const branchesOf = (origin: StartOrigin) =>
  origin.originGit(
    "for-each-ref",
    "--format=%(refname:short)",
    `refs/heads/${hostedBranch}`,
  );

const cards = (page: Page) => ({
  backlog: storyCard(parts(page).backlog, storyA.title),
  active: storyCard(parts(page).taken, storyA.title),
  done: storyCard(parts(page).recentlyDone, storyA.title),
});

test("Return to the Claude Code cloud execution from Recently done after its story branch merged into main", async ({
  dashboard,
  page,
  origin,
  startAgain,
}) => {
  const asked = await serveClaudeSite(page);
  const pin = origin.revision("base");
  trustSubmissionFolder(dashboard.home);
  const dialog =
    await test.step("When I choose Claude Code cloud to execute Story A", async () =>
      (await pressStoryStart(cards(page).backlog, "execution")).chooseCloud(
        "claude",
      ));
  await test.step("Then Start selects a story branch and names its automatic merge", async () => {
    await expect(dialog.dialog).toContainText(
      `/dough-execute-plan ${queuedIdentity} --mode story-branch`,
    );
    await expect(dialog.dialog).toContainText(
      "Start authorizes Claude Code cloud to create a hosted workspace, publish one Take to origin, and publish the work and its closure on a story branch. After the project’s normal checks pass, it merges that branch into main automatically. This dashboard then deletes the merged branch from origin.",
    );
  });
  const attempt = await test.step("When I start it", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return (await accepted).id;
  });
  await test.step("Then it is launched", async () => {
    expect(await settledOutcome(dashboard, attempt)).toMatchObject({
      kind: "launched",
    });
  });
  await test.step("And the hosted start publishes one Take on the pin", async () => {
    expect(await hostedStartReceipt(dashboard.home)).toMatchObject({
      ok: true,
      requestedRevision: pin,
      observedRevision: pin,
    });
  });
  await test.step("And that Take is on its story branch", async () => {
    expect(await origin.takenProfiles()).toMatchObject([
      { host: "claude", mode: "story-branch", branch: hostedBranch },
    ]);
  });
  const taken =
    await test.step("And the attempt published it directly on the pin", async () => {
      expect(
        await origin.originGit("log", "-1", "--format=%B", "main"),
      ).toContain(`Claim-Publisher: claude-cloud.${attempt}\n`);
      expect((await origin.originGit("rev-parse", "main^")).trim()).toBe(pin);
      return mainOf(origin);
    });
  await test.step("And the reloaded Board that shows it Taken keeps its branch on origin", async () => {
    await page.reload();
    await expect(cards(page).active).toHaveCount(1);
    expect(await branchesOf(origin)).toContain(hostedBranch);
  });
  const hosted = hostedDelivery(dashboard.home, origin, "claude");
  const closure =
    await test.step("When the session publishes its work and closure on the story branch alone", () =>
      hosted.publishWorkAndClosure());
  await test.step("Then its integration is withheld", async () => {
    expect(await mainOf(origin)).toBe(taken);
  });
  await test.step("And after a reload the finished session leaves Story A Taken", async () => {
    await page.reload();
    await expect(storyCardSessions(cards(page).active)).toContainText(
      "Hosted session",
    );
    await expect(cards(page).done).toHaveCount(0);
  });
  await test.step("And the branch that alone holds the closure is still on origin", async () => {
    expect(await branchesOf(origin)).toContain(hostedBranch);
  });
  await test.step("And the Taken story's actions open the session on claude.ai", async () => {
    await selectStory(cards(page).active);
    await followToHostedSession(selectedStoryLink(page, openOnWebName));
  });
  await test.step("When the Dashboard is off", async () => {
    await page.goto("about:blank");
    await dashboard.close();
  });
  const integrated =
    await test.step("And the hosted wrap-up merges the branch", async () => {
      expect(hosted.integrate(closure)).toMatchObject({
        ok: true,
        result: { classification: "published" },
      });
      return mainOf(origin);
    });
  await test.step("Then fetched main holds the branch tip", async () => {
    await origin.originGit("merge-base", "--is-ancestor", closure, integrated);
  });
  await test.step("When I start the Dashboard again and return", async () => {
    await startAgain();
    await page.goto("/");
  });
  await test.step("Then Story A is Recently done with its hosted session", async () => {
    await expect(cards(page).active).toHaveCount(0);
    await showColumn(page, "Recently done");
    await expect(storyCardSessions(cards(page).done)).toContainText(
      "Hosted session",
    );
  });
  await test.step("And its merged branch is gone from origin", async () => {
    await expect.poll(() => branchesOf(origin)).toBe("");
  });
  await test.step("And its session entry still opens the same session", async () => {
    await followToHostedSession(
      storyCardSessions(cards(page).done).getByRole("link", {
        name: openOnWebName,
        exact: true,
      }),
    );
    expect(asked).toEqual([hostedSessionUrl, hostedSessionUrl]);
  });
  await test.step("And it was submitted once with main unchanged since the merge", async () => {
    expect(claudeCloudSubmissions(dashboard.home)).toHaveLength(1);
    expect(await mainOf(origin)).toBe(integrated);
  });
});

// The shared story refusals for every host are in
// ../../dashboard/backend-tests/launches/cloud-launch-admission.spec.ts.
test("Claude Code cloud refuses a plan switched to Trunk Mode and is no longer offered", async ({
  dashboard,
  page,
  origin,
}) => {
  trustSubmissionFolder(dashboard.home);
  const { backlog } = cards(page);
  const dialog =
    await test.step("Given I chose Claude Code cloud to execute Story A", async () =>
      (await pressStoryStart(backlog, "execution")).chooseCloud("claude"));
  await test.step("And origin now records a Trunk Mode plan", () =>
    origin.publishRevision({
      message: "Decide Trunk Mode",
      files: storyAPlanDeciding("This plan uses Trunk Mode."),
    }));
  await test.step("When I press Start", () => dialog.start());
  await test.step("Then the card says why and nothing was submitted or taken", async () => {
    await expect(backlog).toContainText("the story's plan decides Trunk Mode");
    expect(claudeCloudSubmissions(dashboard.home)).toHaveLength(0);
    expect(await origin.takenProfiles()).toHaveLength(0);
  });
  const again =
    await test.step("When I reload and choose Claude Code to execute Story A again", async () => {
      await page.reload();
      return (await pressStoryStart(backlog, "execution")).chooseHost("claude");
    });
  await test.step("Then Start offers no cloud for it", async () => {
    await expect(
      again.dialog.getByRole("checkbox", { name: /^Run in/ }),
    ).toHaveCount(0);
  });
});
