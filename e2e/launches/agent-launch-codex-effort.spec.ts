// Codex effort launches with real dialogs, stores and native requests. An
// installed start with effort only resolves the configured
// model in the actual workspace, and workspace confirmation keeps the chosen
// model and effort. Effort choices in the dialog alone are
// ../../dashboard/frontend-tests/launches/launch-native-effort.spec.ts.
import { appendFileSync, existsSync } from "node:fs";
import {
  test,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import { launchStoreFile } from "../../dashboard/test-support/support/launchStore.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { expectAdHocReportingInput } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { installedStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  openBacklog,
  originMain,
  radio,
} from "../../dashboard/test-support/support/sessionDialog.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { storyStart } from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"] });

test("effort-only story startup validates the actual established workspace rather than the execution checkout", async ({
  page,
  github,
  origin,
  codexProtocol: fixture,
}) => {
  if (!fixture) throw new Error("Native fixture missing");
  const native = fixture;
  const workspace = `${origin.project}/.worktrees/story-a`;
  native.configuredModels = {
    [origin.project]: "native-sol",
    [workspace]: "native-luna",
  };
  const initial = await originMain(origin);
  expectServedHomesReach(github, defaultRepository, initial);
  const card = (await openInstalledStoryBoard(page, origin)).card("Story A");
  await storyStart(card, "execution").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Host", { exact: true }).selectOption("codex");
  await dialog
    .getByLabel("Reasoning effort", { exact: true })
    .selectOption("ultra");
  await expect(dialog).toContainText(
    "configured model in the launch workspace",
  );
  expect(native.calls.filter((c) => c.method === "config/read")).toEqual([]);
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    installedStoryBoard(page).launchProblem("Story A"),
  ).toContainText("launch workspace's model", { timeout: 30_000 });
  expectServedHomesReach(github, defaultRepository, await originMain(origin));
  expect(
    native.calls.filter((c) => c.method === "config/read").map((c) => c.params),
  ).toEqual([{ cwd: workspace, includeLayers: false }]);
  expect(native.calls.filter((c) => c.method === "thread/start")).toEqual([]);
  expect(native.calls.filter((c) => c.method === "turn/start")).toEqual([]);
});

test("effort-only ad hoc dialog uses the configured model while omitting model override", async ({
  page,
  dashboard,
  origin,
  codexProtocol: fixture,
}) => {
  if (!fixture) throw new Error("Native fixture missing");
  const native = fixture;
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: (await origin.originGit("rev-parse", "main")).trim(),
    repository: "terryyin/open-dough",
  });
  expectServedHomesReach(
    dashboard.github,
    published.repository,
    published.revision,
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Start session in Open Dough" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Host", { exact: true }).selectOption("codex");
  await dialog
    .getByLabel("Reasoning effort", { exact: true })
    .selectOption("ultra");
  await dialog.getByRole("textbox").fill("Explain the build");
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect
    .poll(() =>
      existsSync(launchStoreFile(dashboard.home))
        ? stored(dashboard.home)[0]?.firstInput?.state
        : undefined,
    )
    .toBe("confirmed");
  expect(stored(dashboard.home)[0]?.request).toMatchObject({ effort: "ultra" });
  expect(stored(dashboard.home)[0]?.request).not.toHaveProperty("model");
  expect(
    native.calls.filter((c) => c.method === "thread/start")[0]?.params,
  ).toEqual({
    cwd: origin.project,
    config: { model_reasoning_effort: "ultra" },
  });
  const turns = native.calls.filter((c) => c.method === "turn/start");
  expect(turns).toHaveLength(1);
  const input = turns[0]?.params["input"] as { type: string; text: string }[];
  const text = input[0]?.text ?? "";
  expectAdHocReportingInput(
    text,
    "Explain the build",
    stored(dashboard.home)[0]?.request,
    dashboard,
  );
  expect(turns[0]?.params).toEqual({
    threadId: native.threadId,
    input: [{ type: "text", text }],
  });
});

test("workspace confirmation keeps model and effort through Back and Continue", async ({
  page,
  dashboard,
  origin,
  codexProtocol: fixture,
}) => {
  if (!fixture) throw new Error("Native fixture missing");
  const native = fixture;
  expectServedHomesReach(
    dashboard.github,
    defaultRepository,
    await originMain(origin),
  );
  const card = await openBacklog(page, origin);
  appendFileSync(`${origin.project}/.gitignore`, "tmp/\n");
  await storyStart(card, "execution").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Host", { exact: true }).selectOption("codex");
  await dialog.getByLabel("Model", { exact: true }).selectOption("native-sol");
  await dialog
    .getByLabel("Reasoning effort", { exact: true })
    .selectOption("ultra");
  await radio(dialog, "Tracking", "One-shot").check();
  await radio(dialog, "Workspace", "Execution checkout").check();
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    dialog.getByRole("heading", {
      name: "Existing changes in the execution checkout",
    }),
  ).toBeVisible();
  expect(native.calls.filter((c) => c.method === "thread/start")).toEqual([]);
  await dialog.getByRole("button", { name: "Back", exact: true }).click();
  await expect(dialog.getByLabel("Model", { exact: true })).toHaveValue(
    "native-sol",
  );
  await expect(
    dialog.getByLabel("Reasoning effort", { exact: true }),
  ).toHaveValue("ultra");
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Continue with existing changes" })
    .click();
  await expect
    .poll(
      () =>
        existsSync(launchStoreFile(dashboard.home))
          ? stored(dashboard.home)[0]?.firstInput?.state
          : undefined,
      { timeout: 30_000 },
    )
    .toBe("confirmed");
  expect(stored(dashboard.home)[0]?.request).toMatchObject({
    model: "native-sol",
    effort: "ultra",
  });
  expect(
    native.calls.filter((c) => c.method === "thread/start")[0]?.params,
  ).toEqual({
    cwd: origin.project,
    model: "native-sol",
    config: { model_reasoning_effort: "ultra" },
  });
});
