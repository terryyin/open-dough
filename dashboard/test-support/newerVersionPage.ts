// A Dashboard page left open while production moves on: the newer-version
// notice it comes to show, and the version its Refresh opens. The spec names
// each version by the page title it was built with.

import type { Page } from "@playwright/test";
import {
  deploymentDocumentName,
  deploymentIdentityMeta,
} from "../src/deploymentIdentity.ts";
import { checkIntervalMs } from "../src/revisionCheckSchedule.ts";
import { expect } from "./support/pageTest.ts";

// The page asks once an interval. A check that meets the preview being
// replaced fails at once and leaves the next one a full interval away; the
// margin is for that next check's answer on a loaded machine.
const noticeTimeout = checkIntervalMs + 5_000;

const newerVersionNotice = (page: Page) =>
  page
    .getByRole("status")
    .filter({ hasText: "A newer Dashboard version is available" });

// Resumes at a page opened before the version served now.
export const pageLeftOpen = (page: Page) => ({
  // A later version is already served, so any reload would have changed the
  // title: the notice came to the page as it was opened.
  async isOfferedRefreshAt(title: string) {
    await expect(newerVersionNotice(page)).toBeVisible({
      timeout: noticeTimeout,
    });
    await expect(page).toHaveTitle(title);
    return outdatedPage(page);
  },
});

const outdatedPage = (page: Page) => ({
  async refresh() {
    await newerVersionNotice(page)
      .getByRole("button", { name: "Refresh", exact: true })
      .click();
    return refreshedPage(page);
  },
});

const refreshedPage = (page: Page) => ({
  // A page just opened has not asked yet, so an absent notice alone would say
  // nothing. The page also carries the identity served now, the two values
  // its checks compare, so they find nothing newer.
  async isCurrentAt(title: string) {
    await expect(page).toHaveTitle(title);
    const served = await page.request.get(
      new URL(deploymentDocumentName, page.url()).href,
    );
    expect(await served.json()).toEqual({
      identity: await page
        .locator(`meta[name="${deploymentIdentityMeta}"]`)
        .getAttribute("content"),
    });
    await expect(newerVersionNotice(page)).toHaveCount(0);
  },
});
