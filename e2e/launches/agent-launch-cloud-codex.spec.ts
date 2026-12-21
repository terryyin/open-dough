import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  keptLaunchRecords,
  launchStoreFile,
} from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  processRunning,
  readExitSignal,
  signal,
} from "../../dashboard/test-support/support/processGroup.ts";

import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { openTerminalFromEntry } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  codexAttaches,
  codexLines,
} from "../../dashboard/test-support/support/codexTerminal.ts";
import {
  cloudSubmissions,
  prepareCloudProject,
  refuseCloudTurn,
  thread,
  unloadCloudThread,
} from "./cloudCodex.ts";

test.use({ preparationHost: "codex" });

test.beforeEach(prepareCloudProject);

test("Cloud refinement sends a chosen model and effort once on the published story", async ({
  dashboard,
  page,
  origin,
}) => {
  const { card, dialog } =
    await test.step("Given I choose Codex Cloud for Story A's refinement", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      const dialog = await (
        await pressStoryStart(card, "refinement")
      ).chooseCloud();
      return { card, dialog };
    });
  await test.step("Then the dialog explains publication before Start", async () => {
    await expect(dialog.dialog).toContainText("Preparing");
    await expect(dialog.dialog).toContainText("origin");
  });
  await test.step("When I configure the opening input", async () => {
    await (await dialog.chooseModel("native-sol")).chooseEffort("ultra");
    await dialog.fillDraft("Keep all directions.");
  });
  const attempt = await test.step("And I press Start", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then acceptance reports a launch without a local story publication", () => {
    expect(attempt).toMatchObject({
      worker: { step: "launch" },
      publication: { kind: "none" },
    });
  });
  await test.step("And the accepted thread appears on Story A", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "launched",
      session: { host: "codex", sessionId: thread },
    });
    await expect(card).toContainText("Codex Cloud");
  });
  const { args, pid, cwd } =
    await test.step("And the native cloud command ran once", () => {
      const calls = cloudSubmissions(dashboard.home);
      if (!calls[0] || calls.length !== 1)
        throw new Error(`Expected one submission, saw ${calls.length}`);
      return calls[0];
    });
  await test.step("And the connected CLI keeps its own folder outside my checkout", () => {
    expect(existsSync(path.join(cwd, ".git"))).toBe(true);
    expect(realpathSync(cwd)).not.toBe(realpathSync(origin.project));
  });
  const instruction =
    await test.step("And the command sends the pair before one prompt", () => {
      const flags = ["--model", "native-sol", "--effort", "ultra"];
      expect(args.slice(0, -1)).toEqual([
        "exec",
        "--cloud",
        "--json",
        ...flags,
      ]);
      return args.at(-1);
    });
  await test.step("And the instruction names the skill, story and published base", () => {
    expect(instruction).toContain(`$dough-story-refinement ${queuedIdentity}`);
    expect(instruction).toContain("terryyin/open-dough");
    expect(instruction).toContain(origin.revision("base"));
  });
  await test.step("And my instruction travels without a local handoff", () => {
    expect(instruction).toContain("Keep all directions.");
    expect(instruction).not.toContain(dashboard.home);
    expect(instruction).not.toMatch(
      /localhost|127\.0\.0\.1|Established preparation/,
    );
  });
  await test.step("And the machine keeps one confirmed session for this story", () => {
    const session = { host: "codex", location: "cloud", sessionId: thread };
    expect(keptLaunchRecords(dashboard)).toEqual([
      expect.objectContaining({
        session: expect.objectContaining(session),
        request: expect.objectContaining({ identity: queuedIdentity }),
        firstInput: { state: "confirmed", instruction },
      }),
    ]);
  });
  await test.step("And the dashboard started no local assignment or reporter", async () => {
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(
      origin.revision("base"),
    );
    expect(existsSync(path.join(origin.project, ".worktrees"))).toBe(false);
    expect(
      existsSync(path.join(dashboard.home, ".open-dough/dashboard/reporting")),
    ).toBe(false);
  });
  await test.step("When I shut down the dashboard while Codex is still connected", () => {
    expect(processRunning(pid)).toBe(true);
    signal(dashboard.pid, "SIGTERM");
  });
  await test.step("Then the CLI exits and the hosted session remains recorded", async () => {
    const client = path.join(dashboard.home, "client");
    await expect.poll(() => readExitSignal(client)).toBe("SIGTERM");
    await expect.poll(() => processRunning(pid)).toBe(false);
    await expect.poll(() => existsSync(cwd)).toBe(false);
    expect(keptLaunchRecords(dashboard)).toMatchObject([
      { session: { location: "cloud", sessionId: thread } },
    ]);
  });
});

test("Cloud refusal after thread creation leaves no confirmed session", async ({
  dashboard,
  page,
}) => {
  const card =
    await test.step("Given Codex will refuse Story A's first turn", () => {
      refuseCloudTurn(dashboard.home);
      return storyCard(parts(page).backlog, "Story A");
    });
  const dialog =
    await test.step("When I choose Codex Cloud for refinement", async () =>
      (await pressStoryStart(card, "refinement")).chooseCloud());
  const attempt = await test.step("And I start it", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then the card reports the refusal and no session was saved", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "failed",
    });
    await expect(card).toContainText("Cloud turn refused");
    expect(existsSync(launchStoreFile(dashboard))).toBe(false);
  });
});

test("Reopen the same hosted refinement after replying, even when the local daemon cannot read the thread", async ({
  page,
  dashboard,
  codexProtocol,
}) => {
  const native = await test.step("Given a connected Codex project", () => {
    if (!codexProtocol) throw new Error("Missing Codex fixture");
    return codexProtocol;
  });
  const entry =
    await test.step("When I start Story A's refinement in Codex Cloud", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      await (
        await (await pressStoryStart(card, "refinement")).chooseCloud()
      ).start();
      return storyCardSessions(card);
    });
  await test.step("Then the story directs me to its hosted terminal", async () => {
    await expect(entry).toContainText("Codex Cloud");
    await expect(entry).toContainText("Hosted session");
    await expect(entry).toContainText("Use the terminal to read and reply");
  });
  const terminal =
    await test.step("When I open the terminal on Story A", async () => {
      await openTerminalFromEntry(entry);
      return terminalScreen(page);
    });
  const first =
    await test.step("Then the retained conversation opens", async () => {
      await terminal.expectText("original retained history");
      return codexAttaches(native)[0];
    });
  const { pid, args: resume } =
    await test.step("And the client resumes the hosted thread from home", () => {
      if (!first) throw new Error("Missing terminal attachment");
      expect(realpathSync(first.cwd)).toBe(realpathSync(dashboard.home));
      return first;
    });
  await test.step("And Codex resumes in cloud mode", () => {
    expect(resume).toEqual(["resume", "--cloud", "--no-alt-screen", thread]);
  });
  await test.step("When I send directions", async () => {
    await terminal.clickScreen();
    await terminal.typeLine("Use the main stairs");
  });
  await test.step("Then the original thread receives my reply and responds", async () => {
    await terminal.expectText("echo Use the main stairs");
    expect(codexLines(native, pid)).toEqual(["Use the main stairs"]);
  });
  await test.step("When I close the terminal", async () => {
    await terminal.close();
    await terminal.expectClosed();
  });
  await test.step("Given the local daemon cannot read the thread", () => {
    unloadCloudThread(native);
  });
  await test.step("When I reload and reopen the terminal", async () => {
    await page.reload();
    await openTerminalFromEntry(entry);
  });
  await test.step("Then Codex resumes the same thread without resubmitting", async () => {
    await terminal.expectText("original retained history");
    expect(codexAttaches(native).map(({ args }) => args)).toEqual([
      resume,
      resume,
    ]);
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
  await test.step("And no local daemon call named the hosted thread", () => {
    expect(
      native.calls.filter(({ params }) => params["threadId"] === thread),
    ).toEqual([]);
  });
});
