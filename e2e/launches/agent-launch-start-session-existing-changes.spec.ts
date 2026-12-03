// The project row's Start session runs in the project's execution checkout on default
// main, so it follows the default-checkout contract of the story dialogs
// (./agent-launch-execution-checkout-warning.spec.ts): with a real bare origin
// (../../dashboard/test-support/support/startOrigin.ts) and the synthetic `claude`, an execution checkout
// holding staged, changed, deleted, or untracked files shows them in the same
// dialog (paths and count, never content) before anything starts. Back
// returns to the text as typed, Cancel starts nothing, and Continue with
// existing changes starts the session in the execution checkout with the changes
// untouched, the developer's text and reporting context, and no story, Take,
// or assignment. Switching to automatic
// landing preserves the choice through Back and carries its established block.
// Clean default launches belong to ./agent-launch-ad-hoc.spec.ts; the launch
// boundary's policy and confirmation rules to
// ../../dashboard/backend-tests/launches/ad-hoc-existing-changes-start.spec.ts.

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import path from "node:path";
import type { RecordedLaunchRequest } from "../../dashboard/src/launchRequest.ts";
import {
  attempts,
  keptStarts,
  recordsOf,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  openProjectLaunch,
  startSession,
} from "../../dashboard/test-support/startSessionPage.ts";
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
import {
  openBacklog,
  originMain,
} from "../../dashboard/test-support/support/originBacklog.ts";
import { recordStarts } from "../../dashboard/test-support/support/startSessionLanding.ts";
import { admittedStory } from "../../dashboard/test-support/support/isolatedSessionAdmissionProof.ts";
import {
  expectExecutionCheckoutSessionLaunch,
  launchStoryIdentity,
} from "../../dashboard/test-support/support/unattachedLaunchAssertions.ts";

const text = "Explain how launch records are stored";
const autoLand = { workspace: "default-checkout", landing: "auto-land" };

const worktrees = (project: string) =>
  execFileSync("git", ["-C", project, "worktree", "list", "--porcelain"], {
    encoding: "utf8",
  });

type Recorded = { readonly request: RecordedLaunchRequest };

test("existing changes warn before a session starts, Back keeps the text, Cancel starts nothing, and Continue starts in the execution checkout with them untouched", async ({
  page,
  dashboard,
  origin,
}) => {
  const starts = recordStarts(origin);
  await openBacklog(page, origin);
  const before = await originMain(origin);
  dirty(origin.project);
  const changes = status(origin.project);
  const places = worktrees(origin.project);

  const launch = await openProjectLaunch(page, "Open Dough");
  const { dialog, draft: instruction, startButton: start } = launch;
  await launch.fillDraft(text);
  await launch.start();

  // The warning replaces the text in the same dialog; nothing started.
  const { heading: warning, back, proceed } = launch.existingChangesWarning();
  await expect(warning).toBeFocused();
  await expect(dialog).toContainText(
    "Continuing includes these changes in this session's result. When committed, all checkout changes are committed together.",
  );
  await expect(dialog).toContainText("4 changed paths");
  await expect(
    dialog.getByRole("list", { name: "4 changed paths" }).getByRole("listitem"),
  ).toHaveText(changedPaths);
  await expect(dialog).toContainText("Wait for review remains selected.");
  await expect(dialog).not.toContainText(content);
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await expect(instruction).toBeHidden();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await attempts(dashboard)).toEqual([]);

  // Back returns to the text as typed, at Start.
  await back.click();
  await expect(start).toBeFocused();
  await expect(instruction).toHaveValue(text);
  await expect(warning).toHaveCount(0);

  // Cancel starts nothing, and the next opening starts empty.
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(startSession(page, "Open Dough")).toBeFocused();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await attempts(dashboard)).toEqual([]);
  expect(await recordsOf(dashboard, "open-dough")).toEqual([]);
  expect(status(origin.project)).toBe(changes);

  await openProjectLaunch(page, "Open Dough");
  await expect(instruction).toHaveValue("");
  await launch.fillDraft(text);
  await launch.choose("After checks", "Automatically land");
  await launch.start();
  await expect(warning).toBeFocused();
  await expect(dialog).toContainText(
    "Automatically land remains selected; verified changes may land without another review.",
  );
  await expect(dialog).not.toContainText("Wait for review remains selected.");
  expect(starts()).toEqual([]);
  await back.click();
  await expect(start).toBeFocused();
  await expect(
    launch.radio("After checks", "Automatically land"),
  ).toBeChecked();
  await expect(instruction).toHaveValue(text);
  await launch.start();
  await expect(warning).toBeFocused();

  // Changes made after the warning was shown are shown again.
  appendFileSync(path.join(origin.project, "notes/untracked.txt"), "more\n");
  await proceed.click();
  await expect(dialog.getByRole("status")).toHaveText(
    "The changes in the execution checkout changed after they were shown; review them again.",
  );
  await expect(warning).toBeFocused();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  const confirmed = status(origin.project);

  // Continue uses the selected landing and retains the developer's text.
  dashboard.claudeScenario("launched");
  await proceed.click();
  await launch.expectHidden();
  const record = await expectExecutionCheckoutSessionLaunch(
    dashboard,
    origin.project,
    "auto-land",
    before,
    text,
    starts,
  );
  expect(record?.request).toMatchObject({
    source: "open-dough",
    workflow: "ad-hoc",
    host: "claude",
    title: text,
    instruction: text,
    policy: autoLand,
  });
  for (const absent of ["existingChanges", "identity"])
    expect(record?.request).not.toHaveProperty(absent);
  for (const absent of ["start", "preparation"])
    expect(record).not.toHaveProperty(absent);
  for (const attempt of (await attempts(dashboard)) as Recorded[])
    expect(attempt.request).not.toHaveProperty("existingChanges");

  // Only the private claim checkout is new. The execution checkout's staged,
  // modified, deleted and untracked changes stayed where the user left them.
  expect(status(origin.project)).toBe(confirmed);
  expect(worktrees(origin.project)).toContain(places);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await admittedStory(origin, text)).toMatchObject({
    identity: launchStoryIdentity(record),
  });
});
