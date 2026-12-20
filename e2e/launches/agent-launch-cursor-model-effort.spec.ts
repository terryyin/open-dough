// A listed Cursor model offers the CLI's reasoning efforts whether or not its
// id names one. Start sends `--model` and `--reasoning-effort` separately, and
// the record keeps them apart. Default can carry an effort without a model.
// An unknown level stays invalid in
// ../../dashboard/frontend-tests/launches/launch-native-effort.spec.ts.
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import {
  expect,
  keptRecord,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { cursorModels } from "../../dashboard/test-support/support/fakeCursor.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";

const effortLevels = ["low", "medium", "high", "xhigh"];

test("a listed Cursor model offers reasoning effort and Start sends the model and effort separately", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  cursor.listModels(cursorModels);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await expect(launch.model.locator("option")).toHaveText([
    "Default (your Grok Build setting)",
    "Auto",
    "GPT-5.2",
  ]);
  const effort = launch.effort;
  await expect(effort).toBeEnabled();
  await expect(effort.locator("option")).toHaveText([
    "Use your Grok Build setting",
    ...effortLevels,
  ]);
  await launch.chooseModel("auto");
  await expect(effort).toBeEnabled();
  await expect(effort.locator("option")).toHaveText([
    "Use your Grok Build setting",
    ...effortLevels,
  ]);
  await launch.fillDraft("why is the CI slow?");
  await launch.chooseModel("gpt-5.2");
  await expect(effort).toBeEnabled();
  await launch.chooseEffort("high");
  await launch.start();

  await expect
    .poll(() => cursor.attaches().length, { timeout: launchWaitMs })
    .toBeGreaterThan(0);
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  expect(prompt).toContain("why is the CI slow?");
  expect(client.args).toEqual([
    "--session-id",
    client.sessionId,
    "--cwd",
    origin.project,
    "--model",
    "gpt-5.2",
    "--reasoning-effort",
    "high",
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(keptRecord(dashboard.home).request).toMatchObject({
    model: "gpt-5.2",
    effort: "high",
  });
});

test("Default with a chosen reasoning effort sends only --reasoning-effort", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  cursor.listModels(cursorModels);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await launch.fillDraft("why is the CI slow?");
  await launch.chooseEffort("high");
  await launch.start();

  await expect
    .poll(() => cursor.attaches().length, { timeout: launchWaitMs })
    .toBeGreaterThan(0);
  const client = cursor.attaches()[0];
  if (client === undefined) {
    throw new Error("Cursor did not start a terminal client.");
  }
  const prompt = client.args.at(-1) ?? "";
  expect(cursor.input(client.pid)).toBe("");
  expect(prompt).toContain("why is the CI slow?");
  expect(client.args).toEqual([
    "--session-id",
    client.sessionId,
    "--cwd",
    origin.project,
    "--reasoning-effort",
    "high",
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(keptRecord(dashboard.home).request).toMatchObject({
    effort: "high",
  });
  expect(keptRecord(dashboard.home).request).not.toHaveProperty("model");
});
