// The Done story's direct-address precondition: Project Intent is opened at
// its address before the Board selects the story. Request accounting that
// counts the selected Done story's reads leaves out the requests that
// precondition sends, and the GitHub asks made while it is open, so each
// count stays the story's own. Project Intent's own reads, and review's, are
// held unanswered while it is open and end unanswered when it closes, so no
// answer of theirs is kept by the page or its boundary for later reads,
// however soon Back to Board follows. Each window belongs to one page and the
// fake GitHub serving it.

import type { Page, Request, Route } from "@playwright/test";
import { storyReviewResultEndpoint } from "../../src/storyReviewResult.ts";
import { githubFor } from "../dashboardTest.ts";
import { authenticatedReadRoute } from "../holdAuthenticatedReads.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";

const openOn = new WeakSet<Page>();
const askingThrough = new WeakSet<FakeGitHub>();
const watched = new WeakSet<Page>();
const sent = new WeakSet<Request>();
const held = new WeakMap<Page, Route[]>();

// The published work and the project list reach the Board; every other read
// names what Project Intent or review reads.
async function holdIntentReads(page: Page, heldOn: Route[]) {
  const hold = async (route: Route) => {
    if (!openOn.has(page)) await route.fallback();
    else heldOn.push(route);
  };
  await page.route(authenticatedReadRoute, async (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.has("intent")) await hold(route);
    else await route.fallback();
  });
  await page.route(`**${storyReviewResultEndpoint}?*`, hold);
}

const endHeld = (heldOn: Route[]) =>
  Promise.all(
    heldOn.splice(0).map((route) => route.abort().catch(() => undefined)),
  );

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
    const heldOn: Route[] = [];
    held.set(page, heldOn);
    await holdIntentReads(page, heldOn);
  }
  openOn.add(page);
  askingThrough.add(github);
  try {
    await reach();
  } finally {
    openOn.delete(page);
    askingThrough.delete(github);
    await endHeld(held.get(page) ?? []);
  }
}

// Accounting listeners registered before the precondition hear a request
// before it is marked, so a request heard while it is open belongs to it.
export const isDoneStoryPreconditionRead = (page: Page, request: Request) =>
  openOn.has(page) || sent.has(request);

// Whether this fake GitHub is asked while its page's precondition is open.
export const isDoneStoryPreconditionOpen = (github: FakeGitHub) =>
  askingThrough.has(github);
