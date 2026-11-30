import { once } from "node:events";
import { renameSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, onTestFinished, test, vi } from "vitest";
import {
  boundaryMiddlewareChain,
  installBoundary,
} from "../../server/localBoundary.ts";
import { localBoundaries } from "../../server/localBoundaries.ts";
import {
  reviewInitialSyncEndpoint,
  reviewInitialSyncStatusSchema,
} from "../../src/reviewInitialSync.ts";
import {
  storyReviewEndpoint,
  storyReviewSchema,
} from "../../src/storyReviewContract.ts";
import type { StoryReviewRead } from "../../src/storyReviewRead.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { trunkModeStory } from "../../test-support/support/storyReviewTrunkMode.ts";
import { takenStoryReader } from "../support/takenStoryReader.ts";

async function coldStory() {
  const story = await takenStoryReader(trunkModeStory({ published: 2 }));
  vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "30000");
  const middlewares = boundaryMiddlewareChain();
  const http = createServer((req, res) => {
    middlewares.handle(req, res);
  });
  const names = new Set([
    "dough-authenticated-read",
    "dough-agent-launch",
    "dough-project-refresh",
  ]);
  const installed = localBoundaries()
    .filter(({ name }) => names.has(name))
    .map(({ install }) => installBoundary(install, middlewares, http));
  await Promise.all(installed.map(({ ready }) => ready));
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  onTestFinished(async () => {
    for (const { close } of installed) await close();
    http.close();
    await once(http, "close");
  });
  const { port } = http.address() as AddressInfo;
  const origin = `http://127.0.0.1:${String(port)}`;
  const request = (
    method: "GET" | "POST",
    path: string,
    query: Readonly<Record<string, string>>,
  ) =>
    rawRequest({
      method,
      url: `${origin}${path}?${new URLSearchParams(query)}`,
      headers: { Origin: origin },
    });
  const observe = async (operation: "status" | "start" | "retry") => {
    const response = await request(
      operation === "status" ? "GET" : "POST",
      reviewInitialSyncEndpoint,
      {
        source: story.subject.source,
        ...(operation === "retry" ? { retry: "true" } : {}),
      },
    );
    expect(response.status).toBe(200);
    return reviewInitialSyncStatusSchema.parse(JSON.parse(response.body));
  };
  const open = async (
    syncRequest: NonNullable<StoryReviewRead["initialSync"]>,
    taken = true,
  ) => {
    const response = await request("GET", storyReviewEndpoint, {
      ...story.subject,
      initialSync: String(syncRequest),
      ...(taken ? { taken: "true" } : {}),
    });
    expect(response.status).toBe(200);
    return storyReviewSchema.parse(JSON.parse(response.body));
  };
  const board = () =>
    request("GET", "/__authenticated-read", {
      source: story.subject.source,
      fresh: "1",
    });
  return {
    origin: story.origin,
    revisions: story.revisions,
    open,
    observe,
    board,
  };
}

test("a cold published review distinguishes its sync requirement from a story with no comparison", async () => {
  const story = await coldStory();

  await expect(story.open(true)).resolves.toEqual({
    kind: "initial-sync-required",
  });
  await expect(story.observe("status")).resolves.toEqual({ kind: "idle" });
  await expect(story.open(true, false)).resolves.toMatchObject({
    kind: "unavailable",
  });
});

test("the resumed open answers at the confirmation, and a stale resume past the reuse window shows the check's notice", async () => {
  const story = await coldStory();
  const { s1: earlier, s2: verified } = story.revisions;
  if (earlier === undefined || verified === undefined)
    throw new Error("The published story needs both recorded revisions.");
  await expect(story.observe("start")).resolves.toEqual({ kind: "running" });
  await expect
    .poll(() => story.observe("status"))
    .toEqual({
      kind: "ready",
      revision: verified,
    });
  const away = `${story.origin}-away`;
  renameSync(story.origin, away);
  try {
    const resumed = await story.open(verified);
    expect(resumed).toMatchObject({ kind: "published-taken", head: verified });
    expect(resumed).not.toHaveProperty("syncFailure");
    vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "0");
    const stale = await story.open(earlier);
    expect(stale).toMatchObject({
      kind: "published-taken",
      head: verified,
    });
    expect(stale).toHaveProperty(
      "syncFailure.problem",
      expect.stringMatching(
        /^fatal: .+ does not appear to be a git repository$/,
      ),
    );
  } finally {
    renameSync(away, story.origin);
  }
});

test("a refused initial attempt stays pending and failed until an explicit retry", async () => {
  const story = await coldStory();
  const verified = story.revisions.s2;
  if (verified === undefined)
    throw new Error("The published story needs a revision.");
  const away = `${story.origin}-away`;
  renameSync(story.origin, away);
  try {
    await expect(story.observe("start")).resolves.toEqual({ kind: "running" });
    await expect
      .poll(() => story.observe("status"))
      .toMatchObject({ kind: "failed" });
    const refusal = await story.observe("status");
    if (refusal.kind !== "failed")
      throw new Error("Expected initial sync to fail.");
    expect(refusal.problem).toMatch(
      /^fatal: .+ does not appear to be a git repository$/,
    );
    await expect(story.open(true)).resolves.toEqual({
      kind: "initial-sync-required",
    });
  } finally {
    renameSync(away, story.origin);
  }
  await expect(story.open(true)).resolves.toEqual({
    kind: "initial-sync-required",
  });
  await expect(story.observe("start")).resolves.toMatchObject({
    kind: "failed",
  });
  await expect(story.observe("retry")).resolves.toEqual({ kind: "running" });
  await expect
    .poll(() => story.observe("status"))
    .toEqual({
      kind: "ready",
      revision: verified,
    });
  await expect(story.open(verified)).resolves.toMatchObject({
    kind: "published-taken",
    head: verified,
  });
});

test("a Board confirmation makes Review warm after an earlier initial sync failure", async () => {
  const story = await coldStory();
  const away = `${story.origin}-away`;
  renameSync(story.origin, away);
  try {
    await story.observe("start");
    await expect
      .poll(() => story.observe("status"))
      .toMatchObject({ kind: "failed" });
  } finally {
    renameSync(away, story.origin);
  }

  await expect(story.board()).resolves.toMatchObject({ status: 200 });
  await expect(story.open(true)).resolves.toMatchObject({
    kind: "published-taken",
    head: story.revisions.s2,
  });
});
