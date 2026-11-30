// Real dialogs, stores and native requests: the story shape starts installed
// work; the ad-hoc shape and the vanished-model case read the worker's launch
// journey. The substitute supplies catalog pages and native identities, never
// dashboard records. Refinement's selection survives its retained start in
// ./agent-launch-preparation-codex.spec.ts; effort launches are
// ./agent-launch-codex-effort.spec.ts; catalog reading and effort choices in
// the dialog alone are
// ../../dashboard/frontend-tests/launches/launch-host-catalog.spec.ts and
// ../../dashboard/frontend-tests/launches/launch-native-effort.spec.ts.
import { existsSync, readFileSync } from "node:fs";
import { launchStoreFile } from "../../dashboard/test-support/support/launchStore.ts";
import path from "node:path";
import type { Page } from "@playwright/test";
import {
  test,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import { test as journeyTest } from "../../dashboard/test-support/support/codexLaunch.ts";
import type { FakeCodex } from "../../dashboard/test-support/support/fakeCodex.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { openTakenBacklog } from "../../dashboard/test-support/launchStoryCardPage.ts";
import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { catalogOrigin } from "../../dashboard/test-support/support/catalogProjectOrigin.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

// The ad-hoc and vanished-model cases use codexLaunch.ts, which gives no
// execution checkout; Start session needs the one an installed origin makes.
test.use({ projectFolders: ["open-dough"] });

// Chooses Native Luna at low effort from a catalog read one page at a time.
async function chooseLuna(page: Page) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Host", { exact: true }).selectOption("codex");
  const models = dialog.getByLabel("Model", { exact: true });
  await expect(models.locator("option")).toHaveText([
    "Use Codex setting",
    "Native Sol",
    "Native Luna",
  ]);
  await models.selectOption("native-luna");
  await dialog
    .getByLabel("Reasoning effort", { exact: true })
    .selectOption("low");
  await expect(dialog).toContainText("Host supplied Luna description");
  return dialog.getByRole("button", { name: "Start", exact: true });
}

// The one launch record and native creation carry the chosen model and effort.
async function expectLunaCreation(
  home: string,
  codexProtocol: FakeCodex,
  workspace: string,
  firstInput: "confirmed" | "not-requested",
) {
  await expect
    .poll(
      () =>
        existsSync(launchStoreFile(home))
          ? stored(home)[0]?.firstInput?.state
          : undefined,
      { timeout: 30_000 },
    )
    .toBe(firstInput);
  const record = stored(home)[0];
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
  return record;
}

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
    revision: (await origin.originGit("rev-parse", "main")).trim(),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  await pressStoryStart(
    parts(page).backlog.getByRole("article", { name: "Story A", exact: true }),
    "execution",
  );
  const start = await chooseLuna(page);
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
  await start.click();
  const workspace = path.join(origin.project, ".worktrees/story-a");
  const record = await expectLunaCreation(
    dashboard.home,
    codexProtocol,
    workspace,
    "confirmed",
  );
  expect(await origin.takenProfiles()).toEqual([
    expect.objectContaining({ host: "codex", model: "native-luna" }),
  ]);
  expect(record?.start?.workspace).toBe(workspace);
});

journeyTest(
  "ad-hoc chooses a discovered model before native creation",
  async ({ page, dashboard, launchJourney, codexProtocol: fixture }) => {
    if (!fixture) throw new Error("Native fixture missing");
    const codexProtocol = fixture;
    codexProtocol.modelPageSize = 1;
    await openTakenBacklog(page, launchJourney);
    await page
      .getByRole("button", { name: "Start session in Open Dough" })
      .click();
    await (await chooseLuna(page)).click();
    const record = await expectLunaCreation(
      dashboard.home,
      codexProtocol,
      path.join(dashboard.home, "git", "open-dough"),
      "not-requested",
    );
    expect(
      codexProtocol.calls.filter((c) => c.method === "turn/start"),
    ).toEqual([]);
    expect(record?.firstInput).toMatchObject({
      state: "not-requested",
      intent: "blank",
    });
  },
);

journeyTest(
  "a vanished explicit model is explained; deliberate default and former dynamic labels remain safe in the real UI",
  async ({ page, dashboard, codexProtocol: fixture }) => {
    if (!fixture) throw new Error("Native fixture missing");
    const codexProtocol = fixture;
    const dynamicId = "<img src=x onerror=alert(1)>";
    const dynamic = {
      model: dynamicId,
      displayName: "Native dynamic model",
      description: "Host description",
      supportedReasoningEfforts: [],
    };
    codexProtocol.models = [dynamic];
    await openInstalledStoryBoard(page, catalogOrigin(dashboard.home));
    const open = page.getByRole("button", {
      name: "Start session in Open Dough",
    });
    const dialog = page.getByRole("dialog");
    await open.click();
    await dialog.getByLabel("Host", { exact: true }).selectOption("codex");
    await dialog.getByLabel("Model", { exact: true }).selectOption(dynamicId);
    codexProtocol.models = [];
    await dialog.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.locator(".start-session-answer")).toContainText(
      "no longer available",
    );
    expect(
      codexProtocol.calls.filter((c) => c.method === "thread/start"),
    ).toEqual([]);
    await open.click();
    await expect(dialog.getByLabel("Model", { exact: true })).toHaveValue("");
    await dialog.getByRole("button", { name: "Start", exact: true }).click();
    await expect
      .poll(() =>
        existsSync(launchStoreFile(dashboard.home))
          ? stored(dashboard.home)[0]?.firstInput?.state
          : undefined,
      )
      .toBe("not-requested");
    await closeSidePanel(terminalPanel(page));
    expect(stored(dashboard.home)[0]?.request).not.toHaveProperty("model");
    codexProtocol.models = [dynamic];
    codexProtocol.threadId = "dynamic-model-thread";
    codexProtocol.history = [];
    await open.click();
    await dialog.getByLabel("Model", { exact: true }).selectOption(dynamicId);
    await dialog.getByRole("button", { name: "Start", exact: true }).click();
    await expect
      .poll(() => stored(dashboard.home)[1]?.firstInput?.state)
      .toBe("not-requested");
    codexProtocol.models = [];
    await reloadUntilRead(page);
    await expect(parts(page).taken).toContainText(
      `Model: ${dynamicId} (requested)`,
    );
    await expect(page.locator("img[src=x]")).toHaveCount(0);
  },
);
