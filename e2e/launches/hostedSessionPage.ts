// The session hosted on claude.ai as the developer reaches it from the Board.
// Its site is answered here, so nothing leaves the browser.
import type { Locator, Page } from "@playwright/test";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { hostedSessionUrl } from "../../dashboard/test-support/support/claudeCloudClient.ts";

export const openOnWebName = "Open on claude.ai";

// Answers claude.ai, and lists the addresses the browser asked it for.
export async function serveClaudeSite(page: Page) {
  const asked: string[] = [];
  await page.context().route("https://claude.ai/**", async (route) => {
    asked.push(route.request().url());
    await route.fulfill({
      contentType: "text/html",
      body: "<h1>The hosted conversation</h1>",
    });
  });
  return asked;
}

// Follows `link` by keyboard, and sees the session open in a tab of its own.
export async function followToHostedSession(link: Locator) {
  const page = link.page();
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  const board = page.url();
  await link.focus();
  await expect(link).toBeFocused();
  const [tab] = await Promise.all([
    page.waitForEvent("popup"),
    page.keyboard.press("Enter"),
  ]);
  await expect(tab).toHaveURL(hostedSessionUrl);
  await expect(
    tab.getByRole("heading", { name: "The hosted conversation" }),
  ).toBeVisible();
  await tab.close();
  expect(page.url()).toBe(board);
}
