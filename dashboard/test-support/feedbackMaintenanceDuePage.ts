// The dashboard and settings observations shared by feedback-maintenance journeys.
import type { Page } from "@playwright/test";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { expect } from "./dashboardTest.ts";
import { expectPublishedRevision } from "./dashboardPage.ts";
import { startSession } from "./startSessionPage.ts";
import { defaultRepository } from "./publishedOriginBasics.ts";
import { expectServedHomesReach } from "./support/fixtureOriginRoute.ts";

// What Open Dough's project row says of feedback maintenance.
export const row = (page: Page) =>
  page.locator(".project-actions-end").getByRole("status");

// The Settings view's Feedback maintenance section.
export const section = (page: Page) =>
  page.getByRole("region", { name: "Feedback maintenance", exact: true });

// The Feedback maintenance section's line on the due date and last launch.
export const settingsLine = (page: Page) =>
  section(page)
    .getByRole("status")
    .filter({ hasText: "Last automatic launch" });

export async function openDashboard(
  page: Page,
  server: DashboardServer,
  revision: string,
) {
  expectServedHomesReach(server.github, defaultRepository, revision);
  await page.goto(server.baseURL);
  await expect(startSession(page, "Open Dough")).toBeVisible();
  await expectPublishedRevision(page, revision);
}

export async function openSettings(page: Page, server: DashboardServer) {
  await page.goto(`${server.baseURL}/?view=settings`);
}
