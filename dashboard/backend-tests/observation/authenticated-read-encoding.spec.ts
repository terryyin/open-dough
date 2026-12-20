import { gunzipSync } from "node:zlib";
import { afterAll, beforeAll, expect, test } from "vitest";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  sessionHistoryQuery,
  storyHistoryKey,
} from "../../src/sessionHistory.ts";
import { backlogPath } from "../../test-support/publishedOriginBasics.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import {
  readUrl,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let revision: string;
const story = "SEED-1#shown";
const sessions = Array.from({ length: 12 }, () =>
  makeMe.aSessionRecord.forStory(story).please(),
);

beforeAll(async () => {
  boundary = await startInProcessAuthenticatedRead();
  const { origin, github } = boundary;
  const published = publishes({
    files: Object.fromEntries(
      sessions.map((record) => [
        sessionRecordPathBeside(backlogPath, record.sessionId),
        JSON.stringify(record),
      ]),
    ),
  });
  github.serve(everyRepository, published);
  revision = published.revision;
  await verifyPublishedBacklog({ baseURL: origin, origin, github }, revision);
});

afterAll(async () => {
  await boundary.close();
});

function listing(encoding?: string) {
  const { origin } = boundary;
  const keys = new Set([
    storyHistoryKey(makeMe.aPublishedSource.openDough.please().id, story),
  ]);
  const named = sessionHistoryQuery({ keys, latest: 0 }).toString();
  return rawRequest({
    url: readUrl(origin, `&revision=${revision}&sessions=published&${named}`),
    headers: {
      Origin: origin,
      ...(encoding !== undefined && { "Accept-Encoding": encoding }),
    },
  });
}

test("gzip transfers fewer bytes for the same complete published session listing", async () => {
  const plain = await listing("identity");
  expect(plain.status).toBe(200);
  expect(JSON.parse(plain.body)).toMatchObject({
    revision,
    sessions: expect.arrayContaining(sessions) as unknown,
  });
  const compressed = await listing("gzip, deflate, br");
  expect(compressed.status).toBe(200);
  expect(compressed.headers).toMatchObject({
    "cache-control": "no-store",
    "content-type": "application/json",
    "content-encoding": "gzip",
    "content-length": String(compressed.raw.length),
    vary: "Accept-Encoding",
  });
  expect(compressed.headers["server-timing"]).toContain("total;dur=");
  expect(compressed.raw.length).toBeLessThan(plain.raw.length);
  expect(gunzipSync(compressed.raw).equals(plain.raw)).toBe(true);
});

test("a listing stays plain when gzip is absent or explicitly refused despite a wildcard", async () => {
  const plain = await listing();
  expect(plain.status).toBe(200);
  expect(JSON.parse(plain.body)).toMatchObject({ revision });
  const declined = await listing("gzip;q=0, *");
  expect(declined.status).toBe(200);
  expect(declined.raw.equals(plain.raw)).toBe(true);
  for (const answer of [plain, declined]) {
    expect(answer.headers["content-encoding"]).toBeUndefined();
    expect(answer.headers).toMatchObject({
      "cache-control": "no-store",
      "content-length": String(answer.raw.length),
      vary: "Accept-Encoding",
    });
  }
});

test("a short revision check stays plain even for a gzip reader", async () => {
  const { origin } = boundary;
  const response = await rawRequest({
    url: readUrl(origin, `&since=${revision}`),
    headers: { Origin: origin, "Accept-Encoding": "gzip" },
  });
  expect(response.headers["content-encoding"]).toBeUndefined();
  expect(JSON.parse(response.body)).toMatchObject({ revision, changed: false });
});
