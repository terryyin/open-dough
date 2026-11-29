// Browser requests for Board record texts, excluding commit and history reads.
import type { Page } from "@playwright/test";
import { collectAuthenticatedReads } from "./support/historicalCreditReads.ts";

export function observeRefreshRecordRequests(page: Page) {
  const requests = collectAuthenticatedReads(page);
  return {
    mark: () => requests.length,
    since: (mark: number) =>
      requests.slice(mark).flatMap((request) => {
        const query = new URL(request).searchParams;
        const path = query.get("path");
        const revision = query.get("revision");
        if (path === null || revision === null || query.has("committed"))
          return [];
        return [`${path}?revision=${query.get("head") ?? revision}`];
      }),
  };
}
