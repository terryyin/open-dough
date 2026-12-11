// An execution start that publishes no Take and whose Claude Code launch
// does not answer within the launch wait, settled by Recheck under Startup
// recovery (../../dashboard/server/launchVerification.ts): the launch keeps
// its one-shot policy. Tracked starts' workspace verification is exercised
// in ./agent-launch-claude-verification.spec.ts.

import { readFileSync } from "node:fs";
import path from "node:path";
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { policyOf } from "../../dashboard/src/agentLaunch.ts";
import type { StartRecord } from "../../dashboard/server/startStore.ts";
import { storyCardSessions } from "../../dashboard/test-support/dashboardPage.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectRecoveryOffered,
  recheckStartup,
  subject,
} from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  openStories,
  test,
} from "../../dashboard/test-support/responsiveStart.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  storyInspect,
  pressStoryStart,
} from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"], launchWaitEnd: true });

// Where this machine keeps its execution starts.
function startsFileOf(dashboard: { home: string }) {
  return path.join(
    dashboard.home,
    ".open-dough/dashboard/execution-starts.json",
  );
}

// The start this machine keeps for Story A, if any.
function keptStart(dashboard: { home: string }) {
  const starts = JSON.parse(
    readFileSync(startsFileOf(dashboard), "utf8"),
  ) as Record<string, Record<string, StartRecord>>;
  return starts["open-dough"]?.[queuedIdentity];
}

// The one launch kept after Recheck, as a session launch record.
function onlyKeptLaunch(dashboard: { home: string }) {
  const records = keptLaunchRecords(dashboard);
  expect(records).toHaveLength(1);
  const [record] = records;
  if (record === undefined || !("session" in record))
    throw new Error("Expected a kept launch");
  return record;
}

test("Recheck of a one-shot start, which publishes no Take, keeps its one-shot policy on the launch it records", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("launched-hang");
  const { story } = await openStories(page, origin);
  const launch = await pressStoryStart(story, "execution");
  await launch.choose("Tracking", "One-shot");
  const acceptance = nextAcceptedAttemptId(page);
  await launch.start();
  await launch.expectHidden();
  const attemptId = await acceptance;
  await expect
    .poll(() => dashboard.heldClaudePid(), {
      timeout: 30_000,
      intervals: [100],
    })
    .toBeDefined();
  await dashboard.endLaunchWait();
  expect((await settledOutcome(dashboard, attemptId)).kind).toBe("uncertain");
  expect((await attempts(dashboard))[0]?.publication.kind).toBe("none");
  const kept = keptStart(dashboard);
  expect(policyOf(kept ?? {}).tracking).toBe("one-shot");
  await expectRecoveryOffered(page);

  await recheckStartup(page, subject);
  await expect(storyCardSessions(story)).toHaveCount(1);
  await expect(await storyInspect(story)).toBeEnabled();
  const record = onlyKeptLaunch(dashboard);
  expect(record.request.workflow).toBe("execution");
  expect(
    policyOf(record.request.workflow === "execution" ? record.request : {}),
  ).toEqual(policyOf(kept ?? {}));
});
