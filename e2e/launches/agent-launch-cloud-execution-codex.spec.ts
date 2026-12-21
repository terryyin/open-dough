import { existsSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { codexAttaches } from "../../dashboard/test-support/support/codexTerminal.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import {
  queuedIdentity,
  repositoryDeciding,
  storyAPlanDeciding,
} from "../../dashboard/test-support/support/queuedStories.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import { cloudSubmissions, prepareCloudProject, thread } from "./cloudCodex.ts";
import { hostedBranch, publishedTake } from "./cloudHostedStart.ts";

test.use({
  preparationHost: "codex",
  originRepository: repositoryDeciding("This plan uses Story Branch Mode."),
});

test("Cloud execution with effort alone leaves the execution Taken with its terminal available after reload", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  const { published, native } =
    await test.step("Given Story A is Ready with a Story Branch Mode plan", () =>
      prepareCloudProject({ codexProtocol, page, origin }));
  const base = await test.step("And the published base has failing CI", () => {
    const base = origin.revision("base");
    published.serveActions(
      actionsForRuns([
        makeMe.aCiRun.with({ headSha: base, conclusion: "failure" }).please(),
      ]),
    );
    return base;
  });
  const dialog =
    await test.step("When I choose Codex Cloud for execution", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      return (await pressStoryStart(card, "execution")).chooseCloud();
    });
  await test.step("Then Start discloses the hosted workspace, single Take and charges", async () => {
    await expect(dialog.dialog).toContainText("hosted workspace");
    await expect(dialog.dialog).toContainText("one Take");
    await expect(dialog.dialog).toContainText("Cloud usage may incur charges.");
  });
  await test.step("And the command selects a story branch for Story A", async () => {
    await expect(dialog.dialog).toContainText(
      `$dough-execute-plan ${queuedIdentity} --mode story-branch`,
    );
    await expect(dialog.dialog).not.toContainText(/trunk/i);
  });
  await test.step("And Start explains the story branch and its automatic merge into main", async () => {
    await expect(dialog.dialog).toContainText(
      "publish the work and its closure on a story branch",
    );
    await expect(dialog.dialog).toContainText(
      "After the project’s normal checks pass, it merges that branch into main automatically",
    );
  });
  await test.step("When I submit my instruction with an effort and the Cloud default model", async () => {
    await dialog.chooseEffort("ultra");
    await dialog.fillDraft("Repair the base.");
    await dialog.start();
  });
  await test.step("Then the failing base needs confirmation before cloud submission", async () => {
    await expect(dialog.baseCiWarning("failed").heading).toBeVisible();
    await expect(dialog.dialog).toContainText(base.slice(0, 7));
    expect(cloudSubmissions(dashboard.home)).toHaveLength(0);
  });
  const attempt = await test.step("When I confirm that base", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.baseCiWarning("failed").proceed.click();
    return accepted;
  });
  await test.step("Then the dashboard starts no local publication", () => {
    expect(attempt).toMatchObject({
      worker: { step: "launch" },
      publication: { kind: "none" },
    });
  });
  const submission =
    await test.step("And Codex receives one opening input", async () => {
      await expect.poll(() => cloudSubmissions(dashboard.home)).toHaveLength(1);
      return cloudSubmissions(dashboard.home)[0];
    });
  const prompt =
    await test.step("And the native command specifies only the chosen effort", () => {
      expect(submission?.args.slice(3, -1)).toEqual(["--effort", "ultra"]);
      return submission?.args.at(-1);
    });
  await test.step("And the execution selects the story and confirmed base", () => {
    expect(prompt).toContain(
      `$dough-execute-plan ${queuedIdentity} --mode story-branch\n`,
    );
    expect(prompt).toContain(`origin/main is exactly ${base}`);
  });
  await test.step("And my instruction travels without a local handoff", () => {
    expect(prompt).toContain("Repair the base.");
    expect(prompt).not.toContain(dashboard.home);
    expect(prompt).not.toMatch(/localhost|127\.0\.0\.1|Established start/);
  });
  await test.step("And the completed turn has a published Take receipt", async () => {
    expect(await publishedTake(dashboard.home, origin)).toMatchObject({
      requestedRevision: base,
      observedRevision: base,
    });
  });
  await test.step("And origin has one new commit, traced to this launch", async () => {
    expect((await origin.originGit("rev-parse", "main^")).trim()).toBe(base);
    const message = await origin.originGit("log", "-1", "--format=%B", "main");
    expect(message).toContain(`Claim-Publisher: codex-cloud.${attempt.id}\n`);
    expect(message).toContain(`Hosted-Launch: ${attempt.id}\n`);
  });
  await test.step("And Story A is Taken on its story branch, published on origin", async () => {
    expect(await origin.takenProfiles()).toMatchObject([
      {
        identity: queuedIdentity,
        host: "codex",
        mode: "story-branch",
        branch: hostedBranch,
      },
    ]);
    expect(await origin.originGit("rev-parse", hostedBranch)).toBe(
      await origin.originGit("rev-parse", "main"),
    );
  });
  await test.step("And the dashboard created no local workspace or reporter", () => {
    expect(existsSync(path.join(origin.project, ".worktrees"))).toBe(false);
    expect(
      existsSync(path.join(dashboard.home, ".open-dough/dashboard/reporting")),
    ).toBe(false);
  });
  const { entry, terminal } =
    await test.step("When I reload the Board", async () => {
      await page.reload();
      const entry = storyCardSessions(storyCard(parts(page).taken, "Story A"));
      return { entry, terminal: terminalScreen(page) };
    });
  await test.step("And I open the terminal on the Taken card", async () => {
    await openTerminalFromEntry(entry);
  });
  await test.step("Then the hosted conversation opens", async () => {
    await terminal.expectText("original retained history");
  });
  await test.step("When I close the terminal", async () => {
    await terminal.close();
    await terminal.expectClosed();
  });
  await test.step("And I reload and reopen it", async () => {
    await page.reload();
    await openTerminalFromEntry(entry);
  });
  await test.step("Then the conversation still shows the original history", async () => {
    await terminal.expectText("original retained history");
  });
  await test.step("And both opens resume the same cloud thread without another submission", () => {
    const resume = ["resume", "--cloud", "--no-alt-screen", thread];
    expect(codexAttaches(native).map(({ args }) => args)).toEqual([
      resume,
      resume,
    ]);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
});

// The other refusals are in
// ../../dashboard/backend-tests/launches/cloud-launch-admission.spec.ts.
test("Start is refused once the published plan has switched to Trunk Mode", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
}) => {
  await test.step("Given a Ready story with a Story Branch Mode plan", () =>
    prepareCloudProject({ codexProtocol, page, origin }));
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog =
    await test.step("And I chose Codex Cloud to execute it", async () =>
      (await pressStoryStart(card, "execution")).chooseCloud());
  await test.step("And origin now records a Trunk Mode plan", () =>
    origin.publishRevision({
      message: "Decide Trunk Mode",
      files: storyAPlanDeciding("This plan uses Trunk Mode."),
    }));
  await test.step("When I press Start", () => dialog.start());
  await test.step("Then the card says why and nothing was submitted or taken", async () => {
    await expect(card).toContainText("the story's plan decides Trunk Mode");
    expect(cloudSubmissions(dashboard.home)).toHaveLength(0);
    expect(await origin.takenProfiles()).toHaveLength(0);
  });
});
