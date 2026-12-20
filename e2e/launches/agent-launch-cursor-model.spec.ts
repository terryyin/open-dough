// Cursor lists native model choices after Default, validates the prompted run,
// and preserves the configured model. The fixture records native argv; sibling
// launch journeys prove that Default sends no --model. Reasoning effort is
// ./agent-launch-cursor-model-effort.spec.ts. The launch boundary's refusals
// of an unlisted model, an unsupported effort or an unestablished scope:
// ../../dashboard/backend-tests/launches/agent-launch-cursor-model-admission.spec.ts.
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";
import path from "node:path";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import {
  expectChosenModelScope,
  expectDefaultLaunchHasNoScope,
} from "../../dashboard/test-support/support/cursorScopeAssertions.ts";
import {
  expect,
  keptRecord,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { cursorModels } from "../../dashboard/test-support/support/fakeCursor.ts";
import { stayedUp } from "../../dashboard/test-support/support/keptCursorTurn.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { expectAdHocReportingInput } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
const sessionNote = "The chosen model applies to this session only.";
const laterSessionsWarning =
  "Grok Build also saves a chosen model as your Grok Build setting for later sessions.";

test("execution on a Cursor-listed model sends it on the prompted run only, scopes it to this session, and says the choice applies to this session", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await (
    await pressStoryStart(
      parts(page).backlog.getByRole("article", {
        name: "Story A",
        exact: true,
      }),
      "execution",
    )
  ).chooseHost("cursor");
  const { dialog, model: models } = launch;
  await expect(models.locator("option")).toHaveText([
    "Default (your Grok Build setting)",
    "Auto",
    "GPT-5.2",
  ]);
  expect(
    await models
      .locator("option")
      .evaluateAll((options) => options.map((option) => option.textContent)),
  ).toEqual(["Default (your Grok Build setting)", "Auto", "GPT-5.2"]);
  await expect(dialog).toContainText(
    "Grok Build starts with your current Grok Build model setting.",
  );
  await expect(dialog).not.toContainText(sessionNote);
  await expect(dialog).not.toContainText(laterSessionsWarning);
  const sharedBefore = cursor.sharedConfig();
  await launch.chooseModel("gpt-5.2");
  await expect(dialog).toContainText(sessionNote);
  await expect(dialog).not.toContainText(laterSessionsWarning);
  expect(cursor.calls()).toEqual([]);
  await launch.fillDraft("Implement the selected slice.");
  await launch.start();

  const entry = page.getByRole("article", {
    name: "Execution session",
    exact: true,
  });
  await expect
    .poll(() => cursor.attaches().length, { timeout: launchWaitMs })
    .toBeGreaterThan(0);
  expect(cursor.calls().map((call) => call.args)).toEqual([]);
  const workspace = path.join(origin.project, ".worktrees", "story-a");
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const sessionId = client.sessionId;
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  expect(prompt.split("\n\n")[0]).toMatch(/^\/dough-execute-plan /);
  expect(client.args).toEqual([
    "--session-id",
    sessionId,
    "--cwd",
    workspace,
    "--model",
    "gpt-5.2",
    ...cursorInitialPromptArgs(prompt),
  ]);
  const record = keptRecord(dashboard.home);
  expect(record.request.model).toBe("gpt-5.2");
  expect(record.session).toMatchObject({
    host: "cursor",
    sessionId,
    continuation: {
      workspace,
      args: ["cursor-agent", "--cwd", workspace, "--resume", sessionId],
    },
  });
  expectChosenModelScope(record, dashboard.home, cursor, client, sharedBefore);
  await stayedUp(cursor, client.pid, 500);
  await openCurrentTakenTerminal(entry);
  await expect.poll(() => cursor.attaches()).toHaveLength(1);
  expect(cursor.attaches()[0]?.pid).toBe(client.pid);
  expect(cursor.attaches()[0]?.args).toEqual([
    "--session-id",
    sessionId,
    "--cwd",
    workspace,
    "--model",
    "gpt-5.2",
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(await origin.takenProfiles()).toEqual([
    expect.objectContaining({ host: "cursor", model: "gpt-5.2" }),
  ]);
  expect(cursor.modelReads().length).toBeGreaterThanOrEqual(2);
  for (const read of cursor.modelReads()) expect(read.args).toEqual(["models"]);
});

test("an unreadable Cursor list is explained, Retry rereads it, and Default still starts", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  cursor.listModels(undefined);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  const { dialog, model: models } = launch;
  const unreadable =
    "Grok Build model choices could not be read. Retry, or use your Grok Build setting.";
  const retry = dialog.getByRole("button", { name: "Retry model choices" });
  await expect(dialog).toContainText(unreadable);
  await expect(models.locator("option")).toHaveText([
    "Default (your Grok Build setting)",
  ]);
  const failedReads = cursor.modelReads().length;

  cursor.listModels(cursorModels);
  await retry.click();
  await expect(models.locator("option")).toHaveText([
    "Default (your Grok Build setting)",
    "Auto",
    "GPT-5.2",
  ]);
  expect(cursor.modelReads().length).toBe(failedReads + 1);

  cursor.listModels(undefined);
  await page.keyboard.press("Escape");
  await openProjectLaunch(page, "Open Dough", "cursor");
  await expect(dialog).toContainText(unreadable);
  await expect(models).toHaveValue("");
  await launch.fillDraft("why is the CI slow?");
  await launch.start();

  await expect
    .poll(() => cursor.attaches().length, { timeout: launchWaitMs })
    .toBeGreaterThan(0);
  expect(cursor.calls().map((call) => call.args)).toEqual([]);
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  expectAdHocReportingInput(
    prompt,
    "why is the CI slow?",
    keptRecord(dashboard.home).request,
    dashboard,
  );
  expect(client.args).toEqual([
    "--session-id",
    client.sessionId,
    "--cwd",
    origin.project,
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(keptRecord(dashboard.home).request).not.toHaveProperty("model");
  expectDefaultLaunchHasNoScope(
    keptRecord(dashboard.home),
    dashboard.home,
    cursor,
    client,
  );
});
