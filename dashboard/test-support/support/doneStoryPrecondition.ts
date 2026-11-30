// The Done story's direct-address precondition: Project Intent is opened at
// its address before the Board selects the story. Request accounting that
// counts the selected Done story's reads leaves out the requests that
// precondition sends, and the GitHub asks made while it is open, so each
// count stays the story's own. Each window belongs to one page and the fake
// GitHub serving it.

import type { Page, Request } from "@playwright/test";
import { githubFor } from "../dashboardTest.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";

const openOn = new WeakSet<Page>();
const askingThrough = new WeakSet<FakeGitHub>();
const watched = new WeakSet<Page>();
const sent = new WeakSet<Request>();

export async function duringDoneStoryPrecondition(
  page: Page,
  reach: () => Promise<void>,
) {
  const github = githubFor(page);
  if (!watched.has(page)) {
    watched.add(page);
    page.on("request", (request) => {
      if (openOn.has(page)) sent.add(request);
    });
  }
  openOn.add(page);
  askingThrough.add(github);
  try {
    await reach();
  } finally {
    openOn.delete(page);
    askingThrough.delete(github);
  }
}

// Accounting listeners registered before the precondition hear a request
// before it is marked, so a request heard while it is open belongs to it.
export const isDoneStoryPreconditionRead = (page: Page, request: Request) =>
  openOn.has(page) || sent.has(request);

// Whether this fake GitHub is asked while its page's precondition is open.
export const isDoneStoryPreconditionOpen = (github: FakeGitHub) =>
  askingThrough.has(github);
