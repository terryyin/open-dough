// Start and Continue requests the launch boundary refuses before dispatch.
import { test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  agentAcceptEndpoint,
  agentContinueEndpoint,
} from "../../src/agentLaunch.ts";
import {
  foreignRequests,
  fromDashboard,
  jsonPost,
  launchBoundary,
  source,
} from "./launchRefusalBoundary.ts";

const identity = "SEED-052#launch-claude-planned-execution";
const title = "Launch execution in a Claude Code background session";
const launch = makeMe.aLaunchRequest
  .executing({ source: source.id, identity, title })
  .please();

test.each([
  ...foreignRequests,
  {
    name: "naming a foreign Host",
    headers: { host: "other.test", origin: "http://other.test" },
  },
])("refuses a Start $name before dispatch", async ({ headers }) => {
  await launchBoundary().expectRefusal(
    agentAcceptEndpoint,
    403,
    jsonPost(launch, headers),
  );
});

for (const [name, status, invalid] of [
  ["naming an activity as its workflow", 400, { workflow: "preparation" }],
  ["with an unknown workflow", 400, { workflow: "review" }],
  ["with an empty identity", 400, { identity: "" }],
  ["with a multi-line identity", 400, { identity: `${identity}\n--help` }],
  ["with an oversized title", 400, { title: "x".repeat(201) }],
  ["with a multi-line title", 400, { title: `${title}\rmore` }],
  ["with an empty title", 400, { title: "" }],
  ["with an oversized instruction", 400, { instruction: "x".repeat(4_001) }],
  ["for an unknown project", 404, { source: "not-a-real-project" }],
] as const) {
  test(`refuses a Start ${name} before dispatch`, async () => {
    await launchBoundary().expectDecision({ ...launch, ...invalid }, status);
  });
}

test("refuses a Start whose JSON body is an array before dispatch", async () => {
  await launchBoundary().expectDecision([], 400);
});

test.each([
  { contentType: "text/plain", body: JSON.stringify(launch), status: 415 },
  { contentType: "application/json", body: "{not json", status: 400 },
])(
  "refuses a non-JSON Start with $contentType before dispatch",
  async ({ contentType, body, status }) => {
    await launchBoundary().expectRefusal(agentAcceptEndpoint, status, {
      method: "POST",
      headers: { ...fromDashboard, "content-type": contentType },
      body,
    });
  },
);

test("refuses a Continue with a malformed attempt before dispatch", async () => {
  await launchBoundary().expectRefusal(
    agentContinueEndpoint,
    400,
    jsonPost({ source: source.id, attempt: "not-an-attempt" }),
  );
});
