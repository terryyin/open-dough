// Machine session and attempt change reads the launch boundary refuses, and
// the change read it answers for an attempt no server runs.
import { expect, test } from "vitest";
import {
  agentChangedEndpoint,
  agentLaunchEndpoint,
} from "../../src/agentLaunch.ts";
import {
  foreignRequests,
  host,
  launchBoundary,
  unknownAttempt,
} from "./launchRefusalBoundary.ts";

test.each(foreignRequests)(
  "refuses a machine session read $name",
  async ({ headers }) => {
    const boundary = launchBoundary();
    await boundary.expectRefusal(agentLaunchEndpoint, 403, { headers });
    expect(boundary.readSessions).not.toHaveBeenCalled();
  },
);

test.each(["POST", "PUT", "DELETE", "PATCH"])(
  "refuses %s on the machine sessions read route before dispatch",
  async (method) => {
    await launchBoundary().expectRefusal(agentLaunchEndpoint, 405, { method });
  },
);

test("refuses an attempt change read from another site", async () => {
  await launchBoundary().expectRefusal(
    `${agentChangedEndpoint}?attempt=${unknownAttempt}`,
    403,
    { headers: { host, origin: "http://other.test" } },
  );
});

test.each([
  "attempt=not-an-attempt",
  `attempt=${unknownAttempt}&seen=-1`,
  `attempt=${unknownAttempt}&seen=1.5`,
  `attempt=${unknownAttempt}&seen=some`,
])("refuses an attempt change read with %s", async (query) => {
  await launchBoundary().expectRefusal(`${agentChangedEndpoint}?${query}`, 400);
});

test("answers the change read for an attempt no server runs", async () => {
  const response = await launchBoundary().send(
    `${agentChangedEndpoint}?attempt=${unknownAttempt}`,
  );
  expect(response).toEqual({ status: 200, body: { changed: true } });
});
