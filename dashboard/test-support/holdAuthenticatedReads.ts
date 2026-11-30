// Holds matching authenticated reads for journeys that observe an in-flight
// request. The route pattern also serves Session details read observations.

import type { Page, Route } from "@playwright/test";
import {
  authenticatedReadEndpoint,
  readingLastCommitAt,
} from "../src/authenticatedReadRules.ts";

export const authenticatedReadRoute = `**${authenticatedReadEndpoint}?*`;

type ReadFailure = {
  readonly error: string;
  readonly recovery?: "transient";
  readonly retryAfterSeconds?: number;
};

type HeldReply = ReadFailure | "abort" | undefined;

async function answer(route: Route, reply: HeldReply): Promise<void> {
  if (reply === undefined) await route.fallback();
  else if (reply === "abort") await route.abort("connectionreset");
  else await route.fulfill({ status: 502, json: reply });
}

// Holds the page's authenticated reads whose query matches `which`. `release`
// lets the held reads be answered; `fail` ends them as an unreachable
// boundary. `failWith` answers with an authenticated-read failure and can
// keep answering it until release. Free `releases` in `test.afterEach` so
// failures while reads are held report promptly.
export async function holdAuthenticatedReadsWhere(
  page: Page,
  which: (params: URLSearchParams) => boolean,
  releases: (() => void)[],
) {
  let settle: (reply: HeldReply) => void = () => undefined;
  const settled = new Promise<HeldReply>((resolve) => {
    settle = resolve;
  });
  let holding = true;
  let laterFailure: ReadFailure | undefined;
  function finish(reply?: HeldReply, persistent = false) {
    holding = false;
    laterFailure = persistent && reply !== "abort" ? reply : undefined;
    settle(reply);
  }
  const release = () => {
    finish();
  };
  releases.push(release);
  const held: Route[] = [];
  await page.route(authenticatedReadRoute, async (route) => {
    if (!which(new URL(route.request().url()).searchParams)) {
      await route.fallback();
      return;
    }
    if (!holding) {
      await answer(route, laterFailure);
      return;
    }
    held.push(route);
    await answer(route, await settled);
  });
  return {
    held: () => held.length,
    release,
    fail: () => {
      finish("abort");
    },
    failWith: (failure: ReadFailure, { persistent = false } = {}) => {
      finish(failure, persistent);
    },
  };
}

// A readable plan has Git history. Give the browser a terminal clock failure
// at the read boundary while the actual plan still renders.
export async function missingClockHistory(
  page: Page,
  revision: string,
  path: string,
) {
  const clock = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("revision") === revision &&
      query.get("path") === path &&
      query.get("committed") === "last",
    [],
  );
  clock.failWith(
    {
      error: `Local Git history does not name a commit while reading ${readingLastCommitAt(path, revision)}.`,
    },
    { persistent: true },
  );
}
