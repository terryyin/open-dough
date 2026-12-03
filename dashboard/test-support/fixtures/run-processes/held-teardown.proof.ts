import { EventEmitter, once } from "node:events";
import { acceptingCursorRunnerPort } from "../../../server/hosts/cursor/runnerProcess.ts";
import { expect, test } from "../../dashboardTest.ts";

test.use({ serverMode: "boundary" });

// Leaves a page request in flight as the body finishes, so the page's
// teardown waits on that handler past its timeout and Playwright ends the
// worker before the dashboard server's teardown runs.
test("times out holding a request", async ({ page, dashboard }) => {
  const requests = new EventEmitter();
  await test.step("Given a dashboard with a held request", async () => {
    expect(await acceptingCursorRunnerPort(dashboard.home)).toBeDefined();
    await page.route("**/held-forever", () => {
      requests.emit("held");
      return new Promise(() => {});
    });
    await page.goto("/");
  });
  await test.step("When the page sends the request", async () => {
    const held = once(requests, "held");
    void page.evaluate(() => fetch("/held-forever")).catch(() => {});
    await held;
  });
});
