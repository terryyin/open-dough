// A completed report naming the next queued story while the landed trunk
// build failed holds that story: the dashboard saves the hold in its
// machine-wide Messages and offers it once to Open Dough's notification
// sender (../../dashboard/server/automaticStartInbox.ts). The sender's own
// captured URL opens the held story, and a read mark on one frontend clears
// the count on another. Real start, launch, trunk integration and reporting
// command over a real bare origin with the synthetic `claude`; fake GitHub
// answers the failed Actions run. Delivery outcomes:
// ../../dashboard/backend-tests/launches/automatic-start-notification.spec.ts.
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { storyB } from "../../Distribution/tests/support/queued-repository.mjs";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { messages } from "../../dashboard/test-support/dashboardPage.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { reportedNamingNext } from "../../dashboard/test-support/support/automaticStartReport.ts";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { heldStartObserveMs } from "../../dashboard/server/automaticStartInbox.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { notificationUrls } from "../../dashboard/test-support/support/sessionAlerts.ts";
import { claimedLaunchWithStoryCommit } from "../../dashboard/test-support/support/storyBranchIntegration.ts";

const runUrl = "https://github.com/terryyin/open-dough/actions/runs/4242";

test("a hold on the failed trunk build alerts once, opens the held story, and its read mark clears every frontend's count", async ({
  page,
  browser,
  dashboard,
  origin,
  github,
}) => {
  const landed =
    await test.step("Given a landed execution whose trunk build failed", async () => {
      const launched = await claimedLaunchWithStoryCommit(
        origin,
        dashboard,
        false,
      );
      await launched.integrated();
      const revision = (await origin.originGit("rev-parse", "main")).trim();
      const failing = actionsForRuns([
        makeMe.aCiRun
          .with({ headSha: revision, conclusion: "failure", url: runUrl })
          .please(),
      ]);
      const published = github.serve("terryyin/open-dough", (call) => {
        const answer = failing(call.argv);
        if (answer !== undefined) return Promise.resolve(answer);
        if (published === undefined) throw new Error("No published origin");
        return published(call);
      });
      return { reporting: launched.reporting, revision };
    });
  await test.step("When it reports completed naming the next queued story", async () => {
    const reported = await reportedNamingNext(
      landed.reporting.command,
      origin.machine,
      storyB.identity,
    );
    expect(reported.ok, reported.stderr).toBe(true);
  });
  const destination =
    await test.step("Then the sender is offered the hold once, with the held story's URL", async () => {
      // The hold is saved and offered at the inbox's next observation, which
      // may start a whole period after the report and then take its own time.
      await expect
        .poll(() => dashboard.notifierCalls().length, {
          timeout: 2 * heldStartObserveMs,
        })
        .toBe(1);
      const [url] = notificationUrls(dashboard);
      expect(url).toBe(
        `${dashboard.origin}/?project=open-dough&story=SEED-B%23b`,
      );
      return url ?? "";
    });
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
  });
  const wide = await desktop.newPage();
  await test.step("And the notification's URL opens the held story on a wide frontend", async () => {
    await wide.goto(destination);
    await expect(
      wide.getByRole("article", { name: storyB.title, exact: true }),
    ).toBeFocused();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openUntilRead(page);
  for (const frontend of [wide, page]) {
    await test.step("And each frontend lists the hold's exact evidence, unread", async () => {
      await messages(frontend).expectUnread(1);
      await messages(frontend).open();
      const entry = messages(frontend).entry(storyB.title);
      await expect(entry).toContainText("trunk build failed");
      await expect(entry).toContainText(`${landed.revision} ${runUrl}`);
      await expect(entry).toContainText("Unread");
    });
  }
  await test.step("When it is marked read on the phone, the wide count clears once shown again and the message stays readable", async () => {
    await messages(page).markRead(storyB.title);
    await messages(page).expectUnread(0);
    await setPageVisibility(wide, "hidden");
    await setPageVisibility(wide, "visible");
    await messages(wide).expectUnread(0);
    await expect(messages(wide).entry(storyB.title)).toContainText(
      "trunk build failed",
    );
    expect(dashboard.notifierCalls()).toHaveLength(1);
  });
  await desktop.close();
});
