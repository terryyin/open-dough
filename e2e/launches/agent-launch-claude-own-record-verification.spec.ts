// Recheck trusts a launch's own durable record even when the host's listing
// no longer names its session, using the latest record when several exist.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { storyCardSessions } from "../../dashboard/test-support/dashboardPage.ts";
import { recheckStartup } from "../../dashboard/test-support/responsiveRecovery.ts";
import type { LaunchAttemptRecord } from "../../dashboard/src/agentLaunch.ts";
import { describedBy } from "../../dashboard/test-support/storyCardSessionListing.ts";
import {
  keepLaunchStore,
  launchStoreFile,
} from "../../dashboard/test-support/support/launchStore.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { readyStory } from "../../dashboard/test-support/launchJourney.ts";
import { identityB } from "../../Distribution/tests/skills/dough-execute-plan/workspace-publication-fixtures.mjs";
import {
  expect,
  test,
  subject,
  uncertainLaunch,
  attemptOf,
} from "../../dashboard/test-support/claudeVerification.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

const openSessionDescription = describedBy(
  "This story has an open session. Mark it done or delete its record to start another.",
);

test.use({ projectFolders: ["open-dough"], launchWaitEnd: true });

for (const count of [1, 2]) {
  test(`Recheck trusts the latest own record among ${String(count)} unlisted sessions without reading the listing or keeping another record`, async ({
    page,
    dashboard,
    origin,
  }) => {
    dashboard.claudeScenario("hang");
    const { card, start, acceptedAt, showPublished, attemptId } =
      await uncertainLaunch(page, dashboard, origin);
    // An older writer left worker facts on a settled uncertain attempt.
    // They cannot make it running, and Recheck must clear them with its outcome.
    const attemptFile = path.join(
      dashboard.home,
      ".open-dough/dashboard/launch-attempts.json",
    );
    const retained = JSON.parse(readFileSync(attemptFile, "utf8")) as Record<
      string,
      LaunchAttemptRecord[]
    >;
    retained["open-dough"] = (retained["open-dough"] ?? []).map((entry) => ({
      ...entry,
      worker: {
        pid: dashboard.pid,
        serverPid: dashboard.pid,
        step: "launch",
        notedAt: entry.acceptedAt,
      },
      slowSince: entry.acceptedAt,
    }));
    writeFileSync(attemptFile, JSON.stringify(retained));
    expect(await attemptOf(dashboard, attemptId)).toMatchObject({
      running: false,
      worker: { pid: dashboard.pid },
    });
    // Story B's own executions, each launched after the attempt was accepted.
    const records = [0, 1].slice(0, count).map((index) =>
      makeMe.aLaunchRecord
        .executing({ identity: identityB, title: readyStory })
        .inClaudeSession({
          sessionId: `unlisted-own-session-${String(index)}`,
          shortId: `own-${String(index)}`,
        })
        .launchedAt(new Date(acceptedAt + index + 1).toISOString())
        .please(),
    );
    const latest = records.at(-1);
    // Deliberately newest first: selection depends on time, not file order.
    const stored = keepLaunchStore(dashboard, {
      "open-dough": records.toReversed(),
    });
    expect(dashboard.claudeListing()).toEqual([]);
    // Page session reads use HOME; verification reads in the execution checkout.
    const verificationListings = () =>
      dashboard
        .claudeCalls()
        .filter(
          (call) =>
            call.argv[0] === "agents" &&
            call.cwd ===
              realpathSync(path.join(dashboard.home, "git/open-dough")),
        );
    const before = verificationListings();
    dashboard.claudeListingFails(true);

    await recheckStartup(page, subject);
    await expect(storyCardSessions(card)).toHaveCount(count);
    await expect(start).toBeDisabled();
    await expect(start).toHaveAccessibleDescription(openSessionDescription);
    await showPublished();
    await expect(await storyInspect(card)).toBeEnabled();
    const settled = await attemptOf(dashboard, attemptId);
    expect(settled.outcome).toEqual({
      kind: "launched",
      session: { host: "claude", sessionId: latest?.session.sessionId },
    });
    expect(settled.worker).toBeUndefined();
    expect(settled.slowSince).toBeUndefined();
    expect(verificationListings()).toEqual(before);
    expect(readFileSync(launchStoreFile(dashboard), "utf8")).toBe(stored);
    expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
  });
}
