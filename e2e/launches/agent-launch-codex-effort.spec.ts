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
import { sessionRecord } from "../../dashboard/server/launchRecordStore.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { expectAdHocReportingInput } from "../../dashboard/test-support/support/reportingInputAssertions.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { installedStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  openProjectLaunch,
  startAndSettle,
} from "../../dashboard/test-support/startSessionPage.ts";
import {
  openBacklog,
  originMain,
} from "../../dashboard/test-support/support/originBacklog.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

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
  expectServedHomesReach(github, defaultRepository, origin.revision("base"));
  const card = (await openInstalledStoryBoard(page, origin)).card("Story A");
  const launch = await (
    await pressStoryStart(card, "execution")
  ).chooseHost("codex");
  await launch.chooseEffort("ultra");
  await expect(launch.dialog).toContainText(
    "configured model in the launch workspace",
  );
  expect(native.calls.filter((c) => c.method === "config/read")).toEqual([]);
  await launch.start();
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
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
  });
  expectServedHomesReach(
    dashboard.github,
    published.repository,
    published.revision,
  );
  await page.goto("/");
  const launch = await openProjectLaunch(page, "Open Dough", "codex");
  await launch.chooseEffort("ultra");
  await launch.fillDraft("Explain the build");
  const outcome = await startAndSettle(page, dashboard, launch);
  if (outcome.kind !== "launched")
    throw new Error(`Expected a launched session: ${JSON.stringify(outcome)}`);
  const record = sessionRecord(stored(dashboard.home), outcome.session);
  expect(record?.firstInput?.state).toBe("confirmed");
  expect(record?.request).toMatchObject({ effort: "ultra" });
  expect(record?.request).not.toHaveProperty("model");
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
    record?.request,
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
    origin.revision("base"),
  );
  const card = await openBacklog(page, origin);
  appendFileSync(`${origin.project}/.gitignore`, "tmp/\n");
  const launch = await (
    await pressStoryStart(card, "execution")
  ).chooseHost("codex");
  await (await launch.chooseModel("native-sol")).chooseEffort("ultra");
  await launch.choose("Tracking", "One-shot");
  await launch.choose("Workspace", "Execution checkout");
  await launch.start();
  const warning = launch.existingChangesWarning();
  await expect(warning.heading).toBeVisible();
  expect(native.calls.filter((c) => c.method === "thread/start")).toEqual([]);
  await warning.back.click();
  await expect(launch.model).toHaveValue("native-sol");
  await expect(launch.effort).toHaveValue("ultra");
  await launch.start();
  await warning.proceed.click();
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
