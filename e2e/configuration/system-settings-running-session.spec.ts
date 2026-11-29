// Opening System settings over a running native session hides its terminal
// without ending or re-attaching it: the same attach keeps its context when
// the dashboard returns.
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { projectAddMachine } from "../../dashboard/test-support/support/projectAddMachine.ts";
import { addProjectOnPage } from "../../dashboard/test-support/support/projectAddPage.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openStartSession } from "../../dashboard/test-support/launchStoryCardPage.ts";
import { processRunning } from "../../dashboard/test-support/support/processGroup.ts";
import {
  back,
  settings,
} from "../../dashboard/test-support/support/systemSettingsPage.ts";
import {
  expectTerminalText,
  focusTerminalInput,
  typeLine,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import { startedSessionTerminal } from "../../dashboard/test-support/support/startedSessionTerminal.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";

let fixture: ReturnType<typeof projectAddMachine>;
test.beforeEach(() => {
  fixture = projectAddMachine();
});
test.afterEach(async () => fixture.close());

test("opening settings preserves one running native session and its attached terminal context", async ({
  page,
}, testInfo) => {
  // Installing and starting the preview here shares the test's time budget
  // with a real native admission, which has its own bounded startup wait.
  test.setTimeout(testInfo.timeout + launchWaitMs);
  await fixture.installAddedProject();
  // The built dashboard mounts the terminal once. The dev server's React
  // StrictMode mounts it twice, and its first socket may still attach
  // before that mount's cleanup hangs it up, so counting attaches there
  // would count StrictMode rather than settings.
  const server = await fixture.start("preview");
  await page.goto(server.baseURL);
  await addProjectOnPage(page);
  fixture.routeAddedCheckout();
  const start = await openStartSession(page, "Sample App");
  await start.submit();
  const session = sessionEntriesIn(parts(page).taken);
  const terminal = await startedSessionTerminal(page, session);
  await expectTerminalText(terminal, "attached");
  await typeLine(page, "before settings");
  await expectTerminalText(terminal, "echo before settings");
  const attach = server.claudeAttaches()[0];
  expect(attach).toBeDefined();
  if (attach === undefined)
    throw new Error("The native terminal did not attach.");
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  await settings(page).click();
  await expect(terminal).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "System settings", exact: true }),
  ).toBeVisible();
  // Viewport changes while settings hide the terminal; touch read, rotation,
  // and Back stay owned by
  // ../../dashboard/frontend-tests/configuration/system-settings-look.spec.ts.
  await page.setViewportSize({ width: 390, height: 320 });
  await page.setViewportSize({ width: 844, height: 390 });
  expect(page.viewportSize()).toEqual({ width: 844, height: 390 });
  expect(server.claudeAttaches()).toHaveLength(1);
  expect(processRunning(attach.pid)).toBe(true);
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  expect(
    await page.evaluate(() => document.activeElement === document.body),
  ).toBe(true);
  await page.keyboard.press("Meta+Shift+Escape");
  await page.keyboard.press("Meta+b");
  await back(page).click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(terminal).toBeVisible();
  await expectTerminalText(terminal, "echo before settings");
  await expect(
    page.getByRole("complementary", { name: "Sessions sidebar", exact: true }),
  ).toBeVisible();
  await focusTerminalInput(terminal);
  await typeLine(page, "after settings");
  await expectTerminalText(terminal, "echo after settings");
  expect(server.claudeAttaches()).toHaveLength(1);
  expect(server.claudeAttaches()[0]?.endedBy).toBeUndefined();
});
