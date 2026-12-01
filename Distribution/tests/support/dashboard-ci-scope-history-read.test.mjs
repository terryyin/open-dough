import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIntentCiHistoryRead } from "../../../dashboard/server/intentCiHistoryRead.ts";
import { contextForAdmittedRead } from "../../../dashboard/server/readDiagnosticContext.ts";
import {
  readIntentCiScopeHistory,
  readIntentCiHistory,
} from "../../../dashboard/src/authenticatedIntentCiHistoryRead.ts";
import { readIntentCiStatus } from "../../../dashboard/src/authenticatedIntentCiStatusRead.ts";
import { ReadProblem } from "../../../dashboard/src/readProblem.ts";
import { noteLimit } from "../../../dashboard/src/readingLimit.ts";
import { makeMe } from "./makeMe.mjs";

test("scope history names a safe path, exact published endpoint and its date", () => {
  const read = parseIntentCiHistoryRead(
    new URLSearchParams({
      intent: "ci-history",
      scope: "dashboard/tests",
      revision: "b".repeat(40),
      through: "2026-11-02T00:00:00Z",
    }),
  );
  assert.deepEqual(read, {
    kind: "intent-ci-history",
    scope: "dashboard/tests",
    revision: "b".repeat(40),
    through: "2026-11-02T00:00:00Z",
  });
  assert.deepEqual(contextForAdmittedRead("open-dough", read), {
    source: "open-dough",
    category: "intent",
    pin: "b".repeat(40),
  });
});

test("a scope history request refuses traversal, mixed reads, duplicate fields and an absent endpoint date", () => {
  for (const query of [
    {
      scope: "../tests",
      revision: "b".repeat(40),
      through: "2026-11-02T00:00:00Z",
    },
    {
      scope: "tests",
      revision: "not-a-revision",
      through: "2026-11-02T00:00:00Z",
    },
    { scope: "tests", revision: "b".repeat(40) },
    { scope: "tests", revision: "b".repeat(40), through: "yesterday" },
    {
      scope: "tests",
      revision: "b".repeat(40),
      through: "2026-11-02T00:00:00Z",
      path: "README.md",
    },
  ])
    assert.equal(
      parseIntentCiHistoryRead(
        new URLSearchParams({ intent: "ci-history", ...query }),
      ).kind,
      "refused",
    );
  assert.equal(
    parseIntentCiHistoryRead(
      new URLSearchParams(
        `intent=ci-history&scope=tests&scope=other&revision=${"b".repeat(40)}&through=2026-11-02T00:00:00Z`,
      ),
    ).kind,
    "refused",
  );
  assert.deepEqual(
    parseIntentCiHistoryRead(new URLSearchParams({ intent: "ci-history" })),
    { kind: "intent-ci-history" },
  );
});

test("the browser reads the local scope boundary and refuses another scope or endpoint's answer", async () => {
  const source = makeMe.aPublishedSource
    .with({
      id: "open-dough",
      repository: "terryyin/open-dough",
      label: "Open Dough",
    })
    .please();
  const endpoint = { revision: "b".repeat(40), at: "2026-11-02T00:00:00Z" };
  const original = globalThis.fetch;
  let answer = makeMe.aScopeHistoryGlance
    .with({
      path: "tests",
      selectedRevision: endpoint.revision,
      availability: "empty",
      entries: [],
    })
    .please();
  let asked;
  globalThis.fetch = async (url) => {
    asked = String(url);
    return Response.json(answer);
  };
  try {
    assert.deepEqual(
      await readIntentCiScopeHistory(
        source,
        "tests",
        endpoint,
        new AbortController().signal,
      ),
      answer,
    );
    assert.equal(
      new URL(asked, "http://localhost").pathname,
      "/__authenticated-read",
    );
    assert.equal(
      new URL(asked, "http://localhost").searchParams.get("scope"),
      "tests",
    );
    assert.equal(
      new URL(asked, "http://localhost").searchParams.get("revision"),
      endpoint.revision,
    );
    assert.equal(
      new URL(asked, "http://localhost").searchParams.get("history"),
      "glance",
    );
    answer = makeMe.aScopeHistoryGlance
      .with({
        path: "other",
        selectedRevision: endpoint.revision,
        availability: "empty",
        entries: [],
      })
      .please();
    await assert.rejects(
      readIntentCiScopeHistory(
        source,
        "tests",
        endpoint,
        new AbortController().signal,
      ),
      /shape this dashboard does not understand/,
    );
    answer = makeMe.aScopeHistoryGlance
      .with({
        path: "tests",
        selectedRevision: "c".repeat(40),
        availability: "empty",
        entries: [],
      })
      .please();
    await assert.rejects(
      readIntentCiScopeHistory(
        source,
        "tests",
        endpoint,
        new AbortController().signal,
      ),
      /shape this dashboard does not understand/,
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("live CI reports the boundary's wait while both collected histories read local evidence", async () => {
  const source = makeMe.aPublishedSource
    .with({
      id: "open-dough",
      repository: "terryyin/open-dough",
      label: "Open Dough",
    })
    .please();
  const endpoint = { revision: "b".repeat(40), at: "2026-11-02T00:00:00Z" };
  const scope = makeMe.aScopeHistoryGlance
    .with({
      path: "tests",
      selectedRevision: endpoint.revision,
      availability: "empty",
      entries: [],
    })
    .please();
  const observation = "a".repeat(64);
  const project = { ...makeMe.aCiHistoryAnswer.please(), observation };
  const originalFetch = globalThis.fetch;
  const originalClock = Date.now;
  const openedAt = 1000;
  const retryAfterSeconds = 90;
  const liveStatus = `/__authenticated-read?source=${source.id}&intent=ci-status`;
  const limited = "GitHub limited live CI acquisition.";
  const calls = [];
  Date.now = () => openedAt;
  globalThis.fetch = async (url) => {
    const request = String(url);
    calls.push(request);
    if (request === liveStatus) {
      return Response.json(
        { error: limited, retryAfterSeconds },
        { status: 502 },
      );
    }
    return Response.json(request.includes("scope=") ? scope : project);
  };
  try {
    noteLimit(60);
    await assert.rejects(
      readIntentCiStatus(source, source.ref, new AbortController().signal),
      (error) => {
        assert.ok(error instanceof ReadProblem);
        assert.equal(error.message, limited);
        assert.equal(
          error.limited?.resumesAt.getTime(),
          openedAt + retryAfterSeconds * 1000,
        );
        return true;
      },
    );
    assert.deepEqual(calls, [liveStatus]);
    assert.deepEqual(
      await readIntentCiScopeHistory(
        source,
        "tests",
        endpoint,
        new AbortController().signal,
      ),
      scope,
    );
    assert.deepEqual(
      await readIntentCiHistory(source, new AbortController().signal),
      { observation, entries: [], reference: undefined },
    );
    assert.equal(calls.length, 3);
    const projectRead = new URL(calls[2], "http://localhost");
    assert.equal(projectRead.pathname, "/__authenticated-read");
    assert.deepEqual([...projectRead.searchParams].sort(), [
      ["gap-reasons", "timing-basis"],
      ["history", "glance"],
      ["intent", "ci-history"],
      ["measure", "time-without-runner-waits"],
      ["source", source.id],
    ]);
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalClock;
  }
});
