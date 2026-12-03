// A Backlog card's launch dialog chooses a one-shot session in the default
// checkout, with the real installed start, a real bare origin
// (../../dashboard/test-support/support/startOrigin.ts) the page reads as GitHub would
// (../../dashboard/test-support/committedOrigin.ts), and the synthetic `claude`. When the default
// checkout holds staged, changed, deleted, or untracked files, Start shows them
// in the same dialog (paths and count, never content) before anything starts:
// no start, no session, nothing published. Back returns to the choices and
// text as they were; Continue with existing changes starts with the landing
// still selected, whichever it is, and a change made after the warning was
// shown asks again. A clean execution checkout starts without a warning.

import { appendFileSync, realpathSync } from "node:fs";
import path from "node:path";
import {
  keptStarts,
  recordsOf,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  changedContent as content,
  changedPaths,
  dirty,
  status,
} from "../../dashboard/test-support/support/executionCheckoutChanges.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  openBacklog,
  originMain,
} from "../../dashboard/test-support/support/originBacklog.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

for (const [workflow, landing, landingLine] of [
  [
    "execution",
    "Automatically land",
    "Automatically land remains selected; verified changes may land without another review.",
  ],
  ["refinement", "Wait for review", "Wait for review remains selected."],
] as const) {
  test(`${workflow}: existing changes warn before anything starts, Back keeps the choices, and Continue keeps ${landing}`, async ({
    page,
    dashboard,
    origin,
  }) => {
    const card = await openBacklog(page, origin);
    const before = await originMain(origin);
    dirty(origin.project);
    const changes = status(origin.project);

    const launch = await pressStoryStart(card, workflow);
    await launch.fillDraft("Tidy the notes.");
    await expect(
      launch.dialog.getByRole("group", { name: "Session" }),
    ).toBeVisible();
    // Standard tracking keeps its workflow's own workspace and publication.
    await expect(
      launch.dialog.getByRole("group", { name: "Workspace" }),
    ).toHaveCount(0);
    await launch.choose("Tracking", "One-shot");
    await expect(launch.radio("Workspace", "Isolated workspace")).toBeChecked();
    await expect(launch.radio("After checks", "Wait for review")).toBeChecked();
    await launch.choose("Workspace", "Execution checkout");
    await launch.choose("After checks", landing);
    await expect(launch.startButton).toHaveAccessibleDescription(
      `Execution checkout · One-shot · ${landing} No assignment is published; the ${
        workflow === "execution" ? "verified result" : "recorded refinement"
      } ${
        landing === "Automatically land"
          ? "lands on origin without another review. Pressing Start authorizes that push."
          : "waits for review and nothing is pushed."
      }`,
    );
    await expect(
      launch.dialog.getByText(
        "The session runs in this project's execution checkout, with its existing changes.",
      ),
    ).toBeAttached();
    await launch.start();

    // The warning replaces the choices in the same dialog; nothing started.
    const { heading: warning, back, proceed } = launch.existingChangesWarning();
    await expect(warning).toBeFocused();
    await expect(launch.dialog).toContainText(
      "Continuing includes these changes in this session's result. When committed, all checkout changes are committed together.",
    );
    await expect(launch.dialog).toContainText("4 changed paths");
    await expect(
      launch.dialog
        .getByRole("list", { name: "4 changed paths" })
        .getByRole("listitem"),
    ).toHaveText(changedPaths);
    await expect(launch.dialog).toContainText(landingLine);
    await expect(launch.dialog).not.toContainText(content);
    await expect(launch.dialog.getByRole("checkbox")).toHaveCount(0);
    await expect(launch.draft).toBeHidden();
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
    expect(await keptStarts(dashboard)).toEqual([]);
    expect(await originMain(origin)).toBe(before);
    expect(status(origin.project)).toBe(changes);

    // Back returns to the choices as they were, at Start.
    await back.click();
    await expect(launch.startButton).toBeFocused();
    await expect(launch.draft).toHaveValue("Tidy the notes.");
    await expect(launch.radio("Tracking", "One-shot")).toBeChecked();
    await expect(launch.radio("Workspace", "Execution checkout")).toBeChecked();
    await expect(launch.radio("After checks", landing)).toBeChecked();

    // Changes made after the warning was shown are shown again.
    await launch.start();
    await expect(warning).toBeFocused();
    appendFileSync(path.join(origin.project, "notes/untracked.txt"), "more\n");
    await proceed.click();
    await expect(launch.dialog.getByRole("status")).toHaveText(
      "The changes in the execution checkout changed after they were shown; review them again.",
    );
    await expect(warning).toBeFocused();
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
    await expect(launch.dialog).toContainText(landingLine);

    // Continue starts with the landing still selected, in the checkout as it
    // is.
    dashboard.claudeScenario("launched");
    await proceed.click();
    await launch.expectHidden();
    await expect(
      card.getByRole("article", {
        name: `${workflow === "execution" ? "Execution" : "Refinement"} session`,
      }),
    ).toBeVisible();
    const [call] = dashboard.claudeLaunchCalls();
    expect(call?.cwd).toBe(realpathSync(origin.project));
    const sent = call?.argv.at(-1) ?? "";
    const flags = `--one-shot --default-main${landing === "Automatically land" ? " --auto-land" : ""}`;
    expect(sent.split("\n\n")[0]).toBe(
      `/${workflow === "execution" ? "dough-execute-plan" : "dough-story-refinement"} SEED-A#a ${flags}`,
    );
    expect(sent).toContain("- workspace role: default-checkout");
    expect(sent).toContain(
      `- landing: ${landing === "Automatically land" ? "auto-land" : "review"}`,
    );
    expect(sent.split("\n\n").at(-1)).toBe("Tidy the notes.");
    const [record] = (await recordsOf(dashboard, "open-dough")) as {
      request: Record<string, unknown>;
    }[];
    expect(record?.request["policy"]).toEqual({
      tracking: "one-shot",
      workspace: "default-checkout",
      landing: landing === "Automatically land" ? "auto-land" : "review",
    });
    expect(record?.request).not.toHaveProperty("existingChanges");
    // The existing changes stay in the checkout for the session; nothing was
    // published.
    expect(status(origin.project)).toContain("staged.txt");
    expect(await originMain(origin)).toBe(before);
    expect(await origin.takenProfiles()).toEqual([]);
  });
}

test("a clean execution checkout starts without a warning", async ({
  page,
  dashboard,
  origin,
}) => {
  const card = await openBacklog(page, origin);
  const launch = await pressStoryStart(card, "execution");
  await launch.choose("Tracking", "One-shot");
  await launch.choose("Workspace", "Execution checkout");
  dashboard.claudeScenario("launched");
  await launch.start();
  await launch.expectHidden();
  // Accepted: the launch goes on after the dialog closed.
  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
  const [call] = dashboard.claudeLaunchCalls();
  expect(call?.cwd).toBe(realpathSync(origin.project));
  expect(call?.argv.at(-1)).toContain("--one-shot --default-main\n");
  expect(await origin.takenProfiles()).toEqual([]);
});
