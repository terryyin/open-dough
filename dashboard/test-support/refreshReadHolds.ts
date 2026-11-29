// Authenticated reads held while a published refresh is underway.
import type { Page } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import { parts, shortRevision } from "./dashboardPage.ts";
import { givePageItsTurns } from "./pageRequestNotes.ts";
import { holdAuthenticatedReadsWhere } from "./holdAuthenticatedReads.ts";

const releases = new WeakMap<Page, (() => void)[]>();

export function releaseRefreshReads(page: Page) {
  for (const release of releases.get(page)?.splice(0) ?? []) release();
}

export function holdRefreshRead(
  page: Page,
  revision: string,
  which: (query: URLSearchParams) => boolean,
) {
  const callbacks = releases.get(page) ?? [];
  releases.set(page, callbacks);
  return holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("source") === "open-dough" &&
      query.get("revision") === revision &&
      which(query),
    callbacks,
  );
}

export function holdRefreshRecord(page: Page, revision: string, path: string) {
  return holdRefreshRead(
    page,
    revision,
    (query) => query.get("path") === path && !query.has("committed"),
  );
}

export async function expectRefreshReadHeld(
  page: Page,
  revision: string,
  read: { held: () => number },
) {
  await expect(parts(page).readRevision).toContainText(shortRevision(revision));
  await expect.poll(read.held).toBe(1);
  await givePageItsTurns(page);
}
