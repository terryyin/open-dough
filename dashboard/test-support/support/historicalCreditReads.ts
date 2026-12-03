// Observes the authenticated reads a completed session's credit asks for a saved
// revision's profiles and profile addition — the historical credit walk.

import type { Page } from "@playwright/test";
import { authenticatedReadEndpoint } from "../../src/authenticatedReadRules.ts";

export function collectAuthenticatedReads(page: Page): string[] {
  const reads: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === authenticatedReadEndpoint) {
      reads.push(request.url());
    }
  });
  return reads;
}

function isHistoricalCreditRead(url: string, revision?: string): boolean {
  const query = new URL(url).searchParams;
  if (revision !== undefined && query.get("revision") !== revision) {
    return false;
  }
  return (
    query.get("agents") === "profiles" || query.get("committed") === "added"
  );
}

export function historicalCreditReads(
  urls: readonly string[],
  revision: string,
): string[] {
  return urls.filter((url) => isHistoricalCreditRead(url, revision));
}

export function profileListingsAt(
  urls: readonly string[],
  revision: string,
): string[] {
  return urls.filter((url) => {
    const query = new URL(url).searchParams;
    return (
      query.get("revision") === revision && query.get("agents") === "profiles"
    );
  });
}

export function readsAtRevision(
  urls: readonly string[],
  revision: string,
): string[] {
  return urls.filter(
    (url) => new URL(url).searchParams.get("revision") === revision,
  );
}
