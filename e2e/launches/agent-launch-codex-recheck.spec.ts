// Codex Recheck rereads startup evidence without requesting native verification
// (a direct verification request:
// ../../dashboard/backend-tests/launches/agent-launch-codex-verify-boundary.spec.ts).
import { agentVerifyEndpoint } from "../../dashboard/src/agentLaunch.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { recheckOf } from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  notRefinedIdentity,
  queuedDashboardRepository,
  notRefinedStory,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  attempts,
  launch,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  test,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { expectInstalledCodexStoryInput } from "./codexLaunchObservation.ts";

const request = makeMe.aLaunchRequest
  .refining({
    identity: notRefinedIdentity,
    title: notRefinedStory,
    host: "codex",
  })
  .please();
const subject = `${notRefinedStory} (${notRefinedIdentity})`;

test.use({ originRepository: queuedDashboardRepository().please() });

test("Recheck rereads evidence and published state without verifying a Codex start", async ({
  dashboard,
  page,
  codexProtocol,
  origin,
}) => {
  if (codexProtocol === undefined) throw new Error("Missing launch fixture.");
  await openInstalledStoryBoard(page, origin);
  const native = codexProtocol;
  native.refuseInput = true;
  expect(JSON.parse((await launch(dashboard, request)).body)).toMatchObject({
    kind: "uncertain",
    reason: "unconfirmed",
  });
  expectInstalledCodexStoryInput(
    dashboard,
    native,
    stored(dashboard.home)[0],
    `$dough-story-refinement ${notRefinedIdentity}`,
  );
  const [before] = await attempts(dashboard);
  await page.reload();
  const recovery = parts(page).startupRecovery;
  const recheck = recheckOf(page, subject);
  await expect(recheck).toBeEnabled();
  const verifications: string[] = [];
  page.on("request", (sent) => {
    if (new URL(sent.url()).pathname === agentVerifyEndpoint)
      verifications.push(sent.url());
  });
  const reread = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/__agent-launch",
  );
  const published = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/__authenticated-read" &&
      !url.searchParams.has("revision")
    );
  });
  await recheck.click();
  await Promise.all([reread, published]);
  expect(verifications).toEqual([]);
  await expect(recovery).not.toContainText("offers no session listing");
  await expect(
    recovery.getByRole("button", {
      name: `Continue refinement start of ${subject}`,
    }),
  ).toBeEnabled();
  expect(await attempts(dashboard)).toEqual([before]);
  expect(
    codexProtocol.calls.filter((call) => call.method === "thread/start"),
  ).toHaveLength(1);
  expect(
    codexProtocol.calls.filter((call) => call.method === "turn/start"),
  ).toHaveLength(1);
});
