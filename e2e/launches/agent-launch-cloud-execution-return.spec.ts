import { hostedOutcomeRef } from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import {
  completionRevision,
  storyA,
  storyB,
  storyPlanPath,
} from "../../Distribution/tests/support/queued-repository.mjs";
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
import { codexAttaches } from "../../dashboard/test-support/support/codexTerminal.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { trunkDecidedRepository } from "../../dashboard/test-support/support/startOrigin.ts";
import { dashboardDeveloper } from "../../dashboard/test-support/support/startOriginInstallation.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  cloudSubmissions,
  expectPublishedTake,
  prepareCloudProject,
  thread,
  unloadCloudThread,
} from "./cloudCodex.ts";

test.use({
  preparationHost: "codex",
  originRepository: trunkDecidedRepository,
});

test("Reopen the cloud execution from Recently done after missing its published closure", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  const { native, published } =
    await test.step("Given Story A is Ready for Trunk Mode", () =>
      prepareCloudProject({ codexProtocol, page, origin }));
  const { backlog, taken, recentlyDone } = parts(page);
  const active = storyCard(taken, storyA.title);
  const done = storyCard(recentlyDone, storyA.title);
  await test.step("When I start Story A in Codex Cloud", async () => {
    const start = await pressStoryStart(
      storyCard(backlog, storyA.title),
      "execution",
    );
    await (await start.chooseCloud()).start();
  });
  await test.step("And the turn ends with only the Take published", () =>
    expectPublishedTake(dashboard.home, origin));
  const agent =
    await test.step("And origin identifies the assigned agent", async () => {
      const name = agentNameOf((await origin.takenProfiles())[0]?.agent);
      if (!name)
        throw new Error("Expected the hosted execution's assigned agent");
      return name;
    });
  await test.step("And I reload the Board", async () => {
    await page.reload();
  });
  await test.step("Then the cloud session is still on the Taken card", async () => {
    await expect(sessionEntryShowing(active, thread)).toContainText(
      "Codex Cloud",
    );
    await expect(done).toHaveCount(0);
  });
  await test.step("And the hosted execution receives receipt authority for that launch", async () => {
    const submitted = cloudSubmissions(dashboard.home)[0]?.args.at(-1);
    expect(submitted).toContain(hostedOutcomeRef);
    expect(submitted).toContain("dough-land/references/hosted-outcome.md");
    const contextLine = submitted
      ?.split("\n")
      .find((part) => part.startsWith('{"project":'));
    if (!contextLine) throw new Error("Missing hosted outcome context");
    const context = JSON.parse(contextLine) as { launch: string };
    expect(context).toEqual({
      project: published.repository,
      story: storyA.identity,
      workflow: "execution",
      launch: expect.stringMatching(
        /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/,
      ),
    });
    expect(keptLaunchRecords(dashboard)).toMatchObject([
      {
        session: { sessionId: thread, hostedOutcomeReference: context.launch },
      },
    ]);
    expect(await origin.originGit("for-each-ref", hostedOutcomeRef)).toBe("");
  });
  await test.step("When I leave the Board", async () => {
    await page.goto("about:blank");
  });
  const closure =
    await test.step("And origin releases the assignment and records Story A as Done", async () => {
      git(origin.project, "pull", "--quiet", "--ff-only", "origin", "main");
      const completion = completionRevision({
        story: storyA,
        queued: [storyB],
        agent,
        host: "codex",
        developer: dashboardDeveloper.name,
        completedAt: new Date().toISOString(),
      });
      return origin.publishRevision({
        ...completion,
        remove: [
          ...(completion.remove ?? []),
          ".planning/seeds/A.md",
          `.planning/${storyPlanPath(storyA)}`,
        ],
      });
    });
  await test.step("And I return with the thread unavailable locally", async () => {
    unloadCloudThread(native);
    await page.goto("/");
  });
  await test.step("Then the Board has read the closure and removed Story A from Taken", async () => {
    await expectPublishedRevision(page, closure);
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
  await test.step("And reopening publishes no new claim", async () => {
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(closure);
  });
});
