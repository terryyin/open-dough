// The Done history a sessions read names is admitted from its URL
// (../../server/sessionsAdmission.ts) as the browser spells it
// (../../src/sessionHistory.ts), or refused.
import { expect, test } from "vitest";
import { agentLaunchEndpoint } from "../../src/agentLaunch.ts";
import {
  historyKeysLimit,
  latestLimit,
  sessionHistoryQuery,
  storyHistoryKey,
} from "../../src/sessionHistory.ts";
import { RefusedRequest } from "../../server/localOrigin.ts";
import { sessionsRequest } from "../../server/sessionsAdmission.ts";

const admitted = (query: string) =>
  sessionsRequest(
    new URL(`http://127.0.0.1${agentLaunchEndpoint}?${query}`),
    {},
  );

const storyKeys = (count: number) =>
  new Set(
    [...Array(count).keys()].map((index) =>
      storyHistoryKey("open-dough", `SEED-052#story-${String(index)}`),
    ),
  );

test("the largest history is admitted as named, within Node's header limit", () => {
  const history = { keys: storyKeys(historyKeysLimit), latest: latestLimit };
  expect(history.keys.size).toBe(historyKeysLimit);
  const query = sessionHistoryQuery(history).toString();
  expect(query.length).toBeLessThan(9_000);
  expect(admitted(query)).toMatchObject({ audience: "overview", history });
});

test.each([
  {
    query: "history=0000001",
    history: { keys: new Set(["0000001"]), latest: 0 },
  },
  { query: "latest=20", history: { keys: new Set(), latest: 20 } },
])("$query alone is admitted", ({ query, history }) => {
  expect(admitted(query)).toMatchObject({ history });
});

test.each([
  "history=",
  "history=short",
  "history=0000001.",
  "history=0000001,0000002",
  "history=0000001&history=0000002",
  "latest=",
  "latest=0",
  "latest=-1",
  "latest=1.5",
  "latest=20&latest=20",
  "audience=attempt&attempt=00000000-0000-4000-8000-000000000001&latest=20",
  "audience=session&host=claude&session=done&history=0000001",
])("refuses %s as a malformed request", (query) => {
  expect(() => admitted(query)).toThrow(
    new RefusedRequest(400, "The sessions request is malformed."),
  );
});

test.each([
  {
    ask: "too many keys",
    query: sessionHistoryQuery({
      keys: storyKeys(historyKeysLimit + 1),
      latest: 0,
    }).toString(),
  },
  { ask: "too many latest", query: `latest=${String(latestLimit + 1)}` },
])("refuses $ask as an oversized request", ({ query }) => {
  expect(() => admitted(query)).toThrow(
    new RefusedRequest(
      400,
      `The sessions request names more history than ${String(historyKeysLimit)} keys or the ${String(latestLimit)} latest sessions.`,
    ),
  );
});
