// Observe requests the Board makes for published Done entries. Fixtures
// hold or fail these requests while ordinary answers come from real Git.

import type { Page } from "@playwright/test";
import { basename } from "node:path";
import { catalogFile } from "../../Distribution/tests/support/revision-done-catalog.mjs";
import {
  authenticatedReadRoute,
  holdAuthenticatedReadsWhere,
} from "./holdAuthenticatedReads.ts";
import { doneDirectory } from "./recentlyDoneRecords.ts";
import { collectAuthenticatedReads } from "./support/historicalCreditReads.ts";

const requests = new WeakMap<Page, string[]>();
const releases = new WeakMap<Page, (() => void)[]>();

export function noteDoneReads(page: Page) {
  if (!requests.has(page)) requests.set(page, collectAuthenticatedReads(page));
}

function doneQueries(page: Page) {
  const urls = requests.get(page);
  if (urls === undefined)
    throw new Error("Start observing Done reads before opening the Board.");
  return urls.map((url) => new URL(url).searchParams);
}

export const isDoneCatalog = (query: URLSearchParams) =>
  query.get("done") === "catalog";

export const asksForDoneRecord = (path: string) => (query: URLSearchParams) =>
  query.get("done") === "bodies" &&
  query.getAll("file").includes(basename(path));

const bodyPaths = (query: URLSearchParams) =>
  query.get("done") === "bodies"
    ? query.getAll("file").map((file) => `${doneDirectory}/${file}`)
    : [];

export const recordsAsked = (page: Page, source?: string) =>
  doneQueries(page)
    .filter((query) => source === undefined || query.get("source") === source)
    .flatMap(bodyPaths);

export const recordsAskedAt = (page: Page, revision: string) =>
  doneQueries(page)
    .filter((query) => query.get("revision") === revision)
    .flatMap(bodyPaths);

export const doneReads = (page: Page) =>
  doneQueries(page).flatMap((query) =>
    (isDoneCatalog(query) ? [catalogFile] : bodyPaths(query)).map((path) => ({
      path,
      revision: query.get("revision"),
    })),
  );

export const doneReadsAt = (page: Page, revision: string) =>
  doneReads(page).flatMap((read) =>
    read.revision === revision ? [read.path] : [],
  );

export function holdDoneRead(
  page: Page,
  which: (query: URLSearchParams) => boolean,
) {
  const callbacks = releases.get(page) ?? [];
  releases.set(page, callbacks);
  return holdAuthenticatedReadsWhere(page, which, callbacks);
}

export function releaseDoneReads(page: Page) {
  for (const release of releases.get(page)?.splice(0) ?? []) release();
}

export async function failFirstDoneRead(
  page: Page,
  which: (query: URLSearchParams) => boolean,
  error: string,
) {
  let failed = false;
  await page.route(authenticatedReadRoute, async (route) => {
    if (!failed && which(new URL(route.request().url()).searchParams)) {
      failed = true;
      await route.fulfill({ status: 502, json: { error } });
    } else {
      await route.fallback();
    }
  });
}

export const doneRecordUnavailable = (path: string) =>
  `The published Done record ${path} could not be read.`;
