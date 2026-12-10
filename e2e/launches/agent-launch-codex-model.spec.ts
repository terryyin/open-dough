// Real dialogs, stores and native requests: the story shape starts installed
// work; the changing-catalog case also owns ad hoc refusal/retry and native
// creation with a discovered model and effort. The substitute supplies catalog
// pages and native identities, never dashboard records. Refinement's selection survives its retained start in
// ./agent-launch-preparation-codex.spec.ts; effort launches are
// ./agent-launch-codex-effort.spec.ts; catalog reading and effort choices in
// the dialog alone are
// ../../dashboard/frontend-tests/launches/launch-host-catalog.spec.ts and
// ../../dashboard/frontend-tests/launches/launch-native-effort.spec.ts.
import { existsSync, readFileSync } from "node:fs";
import { launchStoreFile } from "../../dashboard/test-support/support/launchStore.ts";
import path from "node:path";
import {
  test,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import {
  expectOneThreadStarted,
  test as journeyTest,
} from "../../dashboard/test-support/support/codexLaunch.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { catalogOrigin } from "../../dashboard/test-support/support/catalogProjectOrigin.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";

// The changing-catalog case uses codexLaunch.ts, which gives no execution
// checkout; Start session needs the one an installed origin makes.
test.use({ projectFolders: ["open-dough"] });

test("execution chooses a discovered model before preparation and native creation", async ({
  page,
  dashboard,
  origin,
  codexProtocol: fixture,
}) => {
  if (!fixture) throw new Error("Native fixture missing");
  const codexProtocol = fixture;
  codexProtocol.modelPageSize = 1;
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
  ).chooseHost("codex");
  await expect(launch.model.locator("option")).toHaveText([
    "Use Codex setting",
    "Native Sol",
    "Native Luna",
  ]);
  await launch.chooseModel("native-luna");
  await launch.chooseEffort("low");
  await expect(launch.dialog).toContainText("Host supplied Luna description");
  codexProtocol.beforeInput = () => {
    const starts: unknown = JSON.parse(
      readFileSync(
        path.join(
          dashboard.home,
          ".open-dough/dashboard/execution-starts.json",
        ),
        "utf8",
      ),
    );
    expect(starts).toMatchObject({
      "open-dough": { "SEED-A#a": { model: "native-luna", effort: "low" } },
    });
  };
  await launch.start();
  const workspace = path.join(origin.project, ".worktrees/story-a");
  await expect
    .poll(
      () =>
        existsSync(launchStoreFile(dashboard.home))
          ? stored(dashboard.home)[0]?.firstInput?.state
          : undefined,
      { timeout: 30_000 },
    )
    .toBe("confirmed");
  const record = stored(dashboard.home)[0];
  expect(record?.request.model).toBe("native-luna");
  expect(record?.request.effort).toBe("low");
  expect(
    codexProtocol.calls.filter((c) => c.method === "thread/start"),
  ).toEqual([
    {
      method: "thread/start",
      params: {
        cwd: workspace,
        model: "native-luna",
        config: { model_reasoning_effort: "low" },
      },
    },
  ]);
  expect(
    codexProtocol.calls.some(
      (c) => c.method === "model/list" && c.params["cursor"] === "1",
    ),
  ).toBe(true);
  expect(await origin.takenProfiles()).toEqual([
    expect.objectContaining({ host: "codex", model: "native-luna" }),
  ]);
  expect(record?.start?.workspace).toBe(workspace);
});

journeyTest(
  "stale effort and a vanished model are explained; deliberate default and former dynamic labels remain safe in the real UI",
  async ({ page, dashboard, codexProtocol: fixture }) => {
    if (!fixture) throw new Error("Native fixture missing");
    const codexProtocol = fixture;
    const dynamicId = "<img src=x onerror=alert(1)>";
    const dynamic = {
      model: dynamicId,
      displayName: "Native dynamic model",
      description: "Host description",
      supportedReasoningEfforts: [
        { reasoningEffort: "low", description: "Quick" },
      ],
    };
    await openInstalledStoryBoard(page, catalogOrigin(dashboard.home));
    let launch = await openProjectLaunch(page, "Open Dough", "codex");
    await (await launch.chooseModel("native-sol")).chooseEffort("ultra");
    codexProtocol.models = codexProtocol.models.map((item) => ({
      ...item,
      supportedReasoningEfforts: item.supportedReasoningEfforts.filter(
        (effort) => effort.reasoningEffort !== "ultra",
      ),
    }));
    await launch.start();
    await expect(page.locator(".start-session-answer")).toContainText(
      "no longer supported",
    );
    expect(
      codexProtocol.calls.filter((c) => c.method === "thread/start"),
    ).toEqual([]);

    codexProtocol.models = [dynamic];
    launch = await openProjectLaunch(page, "Open Dough", "codex");
    await launch.chooseModel(dynamicId);
    codexProtocol.models = [];
    await launch.start();
    await expect(page.locator(".start-session-answer")).toContainText(
      "no longer available",
    );
    expect(
      codexProtocol.calls.filter((c) => c.method === "thread/start"),
    ).toEqual([]);
    codexProtocol.catalogError = { code: -32000, message: "Unavailable" };
    launch = await openProjectLaunch(page, "Open Dough", "codex");
    await expect(
      launch.dialog.getByRole("button", { name: "Retry model choices" }),
    ).toBeVisible();
    await expect(launch.effort).toHaveValue("");
    await expect(launch.model).toHaveValue("");
    await launch.start();
    await expect
      .poll(() =>
        existsSync(launchStoreFile(dashboard.home))
          ? stored(dashboard.home)[0]?.firstInput?.state
          : undefined,
      )
      .toBe("not-requested");
    await closeSidePanel(terminalPanel(page));
    expectOneThreadStarted(
      codexProtocol,
      path.join(dashboard.home, "git", "open-dough"),
    );
    expect(stored(dashboard.home)[0]?.request).not.toHaveProperty("model");
    expect(stored(dashboard.home)[0]?.request).not.toHaveProperty("effort");
    delete codexProtocol.catalogError;
    codexProtocol.models = [dynamic];
    codexProtocol.threadId = "dynamic-model-thread";
    codexProtocol.history = [];
    launch = await openProjectLaunch(page, "Open Dough", "codex");
    await launch.chooseModel(dynamicId);
    await launch.chooseEffort("low");
    expect(
      codexProtocol.calls.filter((c) => c.method === "thread/start"),
    ).toHaveLength(1);
    const earlierCallCount = codexProtocol.calls.length;
    expect(stored(dashboard.home)).toHaveLength(1);
    await launch.start();
    await expect
      .poll(() =>
        codexProtocol.calls.filter((c) => c.method === "thread/start"),
      )
      .toHaveLength(2);
    expect(
      codexProtocol.calls
        .slice(earlierCallCount)
        .filter((c) => c.method === "thread/start"),
    ).toEqual([
      {
        method: "thread/start",
        params: {
          cwd: path.join(dashboard.home, "git", "open-dough"),
          model: dynamicId,
          config: { model_reasoning_effort: "low" },
        },
      },
    ]);
    await expect
      .poll(() => stored(dashboard.home)[1]?.firstInput?.state)
      .toBe("not-requested");
    const records = stored(dashboard.home);
    expect(records).toHaveLength(2);
    expect(records[1]?.request).toMatchObject({
      model: dynamicId,
      effort: "low",
    });
    expect(records[1]?.firstInput).toMatchObject({
      state: "not-requested",
      intent: "blank",
    });
    expect(
      codexProtocol.calls
        .slice(earlierCallCount)
        .filter((c) => c.method === "turn/start"),
    ).toEqual([]);
    codexProtocol.models = [];
    await reloadUntilRead(page);
    await expect(parts(page).taken).toContainText(
      `Model: ${dynamicId} (requested)`,
    );
    await expect(page.locator("img[src=x]")).toHaveCount(0);
  },
);
