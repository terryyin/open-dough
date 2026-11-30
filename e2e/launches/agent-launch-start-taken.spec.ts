// A claim published without a session offers Start for its selected Taken
// story among the Dashboard actions (../../dashboard/server/agentLaunches.ts,
// ../../dashboard/src/SelectedKeptStart.tsx), reached through a refused first
// launch (../../dashboard/test-support/keptStartJourney.ts). That story offers
// Start execution described by "Started here, no session yet", its card
// offers none, and no other selected Taken story does. Start there opens the session in the same workspace, never a second
// claim, and the offer goes. The refused launch's answer and kept start at
// the boundary: ../../dashboard/backend-tests/launches/agent-launch-start-taken-refused.spec.ts.

import { readFileSync, realpathSync } from "node:fs";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { machineHome } from "../../dashboard/test-support/machineLaunchRecords.ts";
import path from "node:path";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  keptStartAction,
  reachKeptStart,
  selectKeptStart,
  startAction,
  test,
  workspaceShown,
} from "../../dashboard/test-support/keptStartJourney.ts";
import {
  reloadUntilRead,
  untilPageRequestsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { expectSettledPage } from "../../dashboard/test-support/dashboardPage.ts";
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";

test("the selected Taken story's row offers Start, described by the card's words, while this machine keeps a start with no session, and Start opens the session in the same workspace", async ({
  page,
  dashboard,
  origin,
}) => {
  const { takenStoryCard, otherTakenCard, workspace } = await reachKeptStart(
    page,
    dashboard,
    origin,
  );
  await expectSettledPage(page);
  await selectKeptStart(otherTakenCard);
  await expect(keptStartAction(page)).toHaveCount(0);
  await expect(otherTakenCard).not.toContainText("Started here");
  const keptStart = await selectKeptStart(takenStoryCard);
  await expect(keptStart).toBeVisible();
  await expect(keptStart).toHaveAccessibleDescription(
    /Started here, no session yet/,
  );
  await expect(startAction(takenStoryCard)).toHaveCount(0);

  // Start there opens the session in the same workspace, with no second claim.
  dashboard.claudeScenario("launched");
  await keptStart.click();
  const dialog = page.getByRole("dialog", {
    name: "Start execution in Claude Code",
  });
  await expect(dialog).toContainText(
    "This story's Take is already published on origin, so Start publishes no second Take.",
  );
  await expect(dialog).toContainText(`in workspace ${workspaceShown}`);
  await expect(dialog).not.toContainText("Start also publishes");
  const acceptance = nextAcceptedAttemptId(page);
  await dialog.getByRole("button", { name: "Start" }).click();
  const attemptId = await acceptance;
  await settledOutcome(dashboard, attemptId);
  await untilPageRequestsAnswered(page);
  await expect(
    takenStoryCard.getByRole("list", { name: "Sessions" }),
  ).toContainText(`Workspace ${workspaceShown}`, { timeout: launchWaitMs });
  await expect(keptStartAction(page)).toHaveCount(0);
  await expect(startAction(takenStoryCard)).toHaveCount(0);
  await expect(takenStoryCard).not.toContainText("Started here");

  const launches = dashboard.claudeLaunchCalls();
  expect(launches).toHaveLength(2);
  expect(launches[1]?.cwd).toBe(realpathSync(workspace));
  expect(launches[1]?.cwd).toBe(launches[0]?.cwd);
  expect(launches[1]?.argv.at(-1)).toContain(`- workspace: ${workspace}`);
  const claims = (await origin.takenProfiles()).filter(
    (each) => each["identity"] === queuedIdentity,
  );
  expect(claims).toHaveLength(1);
  // The record keeps the start; the kept start is removed.
  const [record] = keptLaunchRecords(machineHome(origin.machine));
  if (record && !("session" in record))
    throw new Error("Expected a kept launch");
  expect(record?.start?.workspace).toBe(workspace);
  const starts = JSON.parse(
    readFileSync(
      path.join(
        origin.machine,
        "home/.open-dough/dashboard/execution-starts.json",
      ),
      "utf8",
    ),
  ) as Record<string, Record<string, unknown>>;
  expect(starts["open-dough"]?.[queuedIdentity]).toBeUndefined();

  // Still gone after another reload.
  await reloadUntilRead(page);
  await expectSettledPage(page);
  await expect(takenStoryCard).toBeVisible();
  await selectKeptStart(takenStoryCard);
  await expect(keptStartAction(page)).toHaveCount(0);
  await expect(startAction(takenStoryCard)).toHaveCount(0);
});
