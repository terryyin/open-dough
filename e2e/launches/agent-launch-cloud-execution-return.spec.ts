import { hostedOutcomeRef } from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import type { Page } from "@playwright/test";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import {
  expectCloudOpeningSettings,
  expectPublishedRevision,
  parts,
  sessionEntryShowing,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { codexAttaches } from "../../dashboard/test-support/support/codexTerminal.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  cloudSubmissions,
  prepareCloudProject,
  submittedHostedOutcome,
  thread,
  unloadCloudThread,
} from "./cloudCodex.ts";
import {
  deletingABranch,
  hostedDelivery,
  mainOf,
  ontoMain,
  refusePushes,
} from "./cloudHostedDelivery.ts";
import { hostedBranch, publishedTake } from "./cloudHostedStart.ts";

test.use({ preparationHost: "codex" });

const cards = (page: Page) => ({
  active: storyCard(parts(page).taken, storyA.title),
  done: storyCard(parts(page).recentlyDone, storyA.title),
});

// Story A started in the cloud from the Board, its work and closure then
// published on its story branch alone.
async function finishedOnItsBranch(
  page: Page,
  origin: StartOrigin,
  home: string,
) {
  await test.step("When I start Story A in Codex Cloud", async () => {
    const start = await pressStoryStart(
      storyCard(parts(page).backlog, storyA.title),
      "execution",
    );
    await (await start.chooseCloud()).start();
  });
  const taken =
    await test.step("And the hosted workflow takes it", async () => {
      await publishedTake(home, origin);
      return mainOf(origin);
    });
  const hosted = hostedDelivery(home, origin);
  const closure =
    await test.step("And publishes its work and closure on the story branch alone", () =>
      hosted.publishWorkAndClosure());
  await test.step("Then main still has only the Take", async () => {
    expect(await mainOf(origin)).toBe(taken);
  });
  return { hosted, closure, taken };
}

const takesOn = async (origin: StartOrigin) =>
  (await origin.originGit("log", "--format=%B", "main")).match(
    /^Claim-Identity: /gm,
  )?.length;

async function expectStillTaken(page: Page) {
  await page.reload();
  const { active, done } = cards(page);
  await expect(sessionEntryShowing(active, thread)).toContainText(
    "Codex Cloud",
  );
  await expect(done).toHaveCount(0);
}

test("Reopen the cloud execution from Recently done after its story branch merged into main while I was away", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  const { native, published } =
    await test.step("Given Story A is Ready with a plan that decides no mode", () =>
      prepareCloudProject({ codexProtocol, page, origin }));
  const { hosted, closure } = await finishedOnItsBranch(
    page,
    origin,
    dashboard.home,
  );
  await test.step("And the confirmed thread holds the outcome binding but has no terminal receipt", async () => {
    submittedHostedOutcome(dashboard.home, keptLaunchRecords(dashboard), {
      project: published.repository,
      story: storyA.identity,
      workflow: "execution",
    });
    expect(await origin.originGit("for-each-ref", hostedOutcomeRef)).toBe("");
  });
  await test.step("And the Board still shows Story A Taken with its cloud session", () =>
    expectStillTaken(page));
  await test.step("When I leave the Board", async () => {
    await page.goto("about:blank");
  });
  const other =
    await test.step("And another writer publishes on main", async () => {
      git(origin.project, "pull", "--quiet", "--ff-only", "origin", "main");
      return origin.publishRevision({
        message: "Publish other work",
        files: { "other.txt": "Other work\n" },
      });
    });
  const integrated =
    await test.step("And the hosted wrap-up integrates the finished branch", async () => {
      expect(hosted.integrate(closure)).toMatchObject({
        ok: true,
        result: { classification: "published" },
      });
      const main = await mainOf(origin);
      for (const tip of [closure, other])
        await origin.originGit("merge-base", "--is-ancestor", tip, main);
      return main;
    });
  await test.step("And main's CI accepts the integrated revision", async () => {
    expect(await hosted.acceptedCi(other, integrated)).toMatchObject({
      verdict: "success",
      shutdown: { status: "confirmed" },
    });
  });
  await test.step("And I return with the thread unavailable locally", async () => {
    unloadCloudThread(native);
    await page.goto("/");
  });
  const { active, done } = cards(page);
  await test.step("Then the Board has read the merge and removed Story A from Taken", async () => {
    await expectPublishedRevision(page, integrated);
    await expect(active).toHaveCount(0);
  });
  await test.step("When I view Recently done", () =>
    showColumn(page, "Recently done"));
  const entry =
    await test.step("Then the original session is on the completed story", async () => {
      await expect(done).toContainText(storyA.identity);
      const session = sessionEntryShowing(done, thread);
      await expect(session).toContainText("Hosted session");
      return session;
    });
  await test.step("And its omitted settings read as Default with an unknown opening turn", () =>
    expectCloudOpeningSettings(entry, {
      model: ["Default", "Unknown"],
      effort: ["Default", "Unknown"],
    }));
  await test.step("When I open its terminal", () =>
    openTerminalFromEntry(entry));
  await test.step("Then the original execution history opens", async () => {
    await terminalScreen(page).expectText("original retained history");
  });
  await test.step("And Codex resumes that cloud thread without resubmitting", () => {
    expect(codexAttaches(native).map(({ args }) => args)).toEqual([
      ["resume", "--cloud", "--no-alt-screen", thread],
    ]);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
  await test.step("And reopening publishes nothing", async () => {
    expect(await mainOf(origin)).toBe(integrated);
  });
});

test("A refused merge leaves the story Taken until it is accepted, and a refused cleanup does not merge again", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  await test.step("Given Story A is Ready with a plan that decides no mode", () =>
    prepareCloudProject({ codexProtocol, page, origin }));
  const { hosted, closure, taken } = await finishedOnItsBranch(
    page,
    origin,
    dashboard.home,
  );
  const branchTip = async () =>
    (await origin.originGit("rev-parse", hostedBranch)).trim();
  await test.step("When origin refuses the merge", () => {
    const main = refusePushes(origin, ontoMain);
    expect(hosted.integrate(closure).ok).toBe(false);
    main.allow();
  });
  await test.step("Then the finished branch is kept and main has only the Take", async () => {
    expect(await branchTip()).toBe(closure);
    expect(await mainOf(origin)).toBe(taken);
  });
  await test.step("And the Board still shows Story A Taken, not done", () =>
    expectStillTaken(page));
  const integrated =
    await test.step("When the same integration runs again", async () => {
      expect(hosted.integrate(closure)).toMatchObject({ ok: true });
      return mainOf(origin);
    });
  await test.step("Then main holds the finished branch from the same Take", async () => {
    await origin.originGit("merge-base", "--is-ancestor", closure, integrated);
    expect(await takesOn(origin)).toBe(1);
  });
  await test.step("And when origin refuses to delete the branch, it stays outstanding", async () => {
    const deletion = refusePushes(origin, deletingABranch);
    expect(hosted.retire(storyA.identity, integrated).ok).toBe(false);
    expect(await branchTip()).toBe(closure);
    deletion.allow();
  });
  await test.step("And retrying only the cleanup removes it without another merge", async () => {
    expect(hosted.retire(storyA.identity, integrated)).toMatchObject({
      ok: true,
      result: { remoteBranch: "removed" },
    });
    expect(await mainOf(origin)).toBe(integrated);
  });
  await test.step("And the reloaded Board shows Story A done once", async () => {
    await page.reload();
    await showColumn(page, "Recently done");
    await expect(cards(page).done).toContainText(storyA.identity);
    await expect(cards(page).active).toHaveCount(0);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
});
