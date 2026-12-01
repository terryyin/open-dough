// Follow-up cards and detail are read in Review at the trunk the shared
// refresh verified, so they survive the execution checkout's removal, and an
// unverified trunk answers retryably until origin is reachable again.
import { once } from "node:events";
import { realpathSync, renameSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { Connect } from "vite";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import { installProjectConfigurationMiddleware } from "../../server/projectConfigurationBoundary.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { ciFollowUpEndpoint } from "../../src/ciFollowUp.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { secondIdentity } from "../support/landedCiFollowUpSecondIdentity.ts";
import {
  buildAt,
  endpointIdentity,
  openFollowUpCheckout,
  recoveredRequest,
  source,
  target,
} from "../support/landedCiFollowUpReadingCase.ts";

test("saved exact follow-up is read without the checkout, and an unverified trunk is retryable until origin returns", async () => {
  const checkout = await openFollowUpCheckout();
  const { landing: completion, later, secondDone } = checkout.revisions;
  const stopped = new AbortController();
  let reuseMs = 60_000;
  const refresh = new ProjectRefresh({ reuseMs: () => reuseMs });
  onTestFinished(async () => {
    stopped.abort();
    await refresh.close();
  });
  const original = buildAt(completion, 71, "2026-11-10T07:00:00.000Z", 120_000);
  const repeat = buildAt(
    completion,
    71,
    "2026-11-10T07:05:00.000Z",
    100_000,
    2,
  );
  const entryAt = (
    revision: string,
    receipt: string,
    identity = endpointIdentity,
  ) =>
    makeMe.aCiFollowUpEntry
      .with({
        project: source.id,
        identity,
        revision,
        target,
        eligible: true,
        receipts: [`71000000-0000-4000-8000-0000000000${receipt}`],
        request: recoveredRequest(
          revision,
          { ...original, revision },
          { ...repeat, revision },
          [],
        ),
      })
      .please();
  await changeFollowUps(() => ({
    landings: {
      [followUpKey(source.id, { target, revision: completion })]: entryAt(
        completion,
        "71",
      ),
      [followUpKey(source.id, { target, revision: later })]: entryAt(
        later,
        "72",
      ),
      [followUpKey(source.id, { target, revision: secondDone })]: entryAt(
        secondDone,
        "73",
        secondIdentity,
      ),
    },
  }));
  const integration = realpathSync(checkout.integration);
  const recording = stubRemoteRequestRecording(checkout.fixture);
  renameSync(checkout.integration, `${checkout.integration}-gone`);
  let handler: Connect.NextHandleFunction | undefined;
  const close = installProjectConfigurationMiddleware(refresh)(
    {
      use: (next) => {
        handler = next;
      },
    },
    undefined as never,
  );
  const server = http.createServer((req, res) => {
    handler?.(req, res, () => res.writeHead(404).end());
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  onTestFinished(async () => {
    close();
    server.close();
    await once(server, "close");
  });
  const origin = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  const read = async (query = "") => {
    const response = await rawRequest({
      url: `${origin}${ciFollowUpEndpoint}?id=${source.id}${query}`,
      headers: { "Sec-Fetch-Site": "same-origin" },
    });
    return {
      status: response.status,
      body: JSON.parse(response.body) as unknown,
    };
  };
  const detail = (revision: string) =>
    `&identity=${encodeURIComponent(endpointIdentity)}&revision=${revision}`;
  const confirmed = {
    publishedRevision: checkout.trunkSha,
    cards: [
      { revision: completion, identity: endpointIdentity, kind: "recovered" },
      { revision: secondDone, identity: secondIdentity, kind: "recovered" },
    ],
  };

  await expect(read()).resolves.toMatchObject({ status: 200, body: confirmed });
  await expect(read(detail(completion))).resolves.toMatchObject({
    status: 200,
    body: { original: { runId: 71, runAttempt: 1, ms: 120_000 } },
  });
  await expect(read(detail(later))).resolves.toMatchObject({ status: 404 });

  expect(recording.fetchesIn(integration)).toBe(0);
  expect(
    recording.requests().filter((request) => request.command === "ls-remote"),
    "one shared origin check answers both identities in the list and both details",
  ).toHaveLength(1);

  reuseMs = 0;
  renameSync(checkout.origin, `${checkout.origin}-offline`);
  await expect(read()).resolves.toMatchObject({ status: 503 });
  await expect(read(detail(completion))).resolves.toMatchObject({
    status: 503,
  });

  renameSync(`${checkout.origin}-offline`, checkout.origin);
  await expect(read()).resolves.toMatchObject({ status: 200, body: confirmed });
});
