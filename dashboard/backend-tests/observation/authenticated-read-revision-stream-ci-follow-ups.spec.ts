import { get, type IncomingMessage } from "node:http";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { installAuthenticatedReadMiddleware } from "../../server/authenticatedRead.ts";
import { CiFollowUpChanges } from "../../server/ciFollowUpChanges.ts";
import { updateRepeat } from "../../server/ciFollowUpRetention.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { routeOriginThroughHome } from "../../test-support/support/fixtureOriginRoute.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { openFollowUpRequest } from "../support/ciFollowUpStreamFixture.ts";
import {
  followUpCheckoutDescription,
  source,
} from "../support/landedCiFollowUpReadingCase.ts";
import { streamUrl } from "./revisionStreamBoundary.ts";

async function wireSetup() {
  const checkout = await materializeRepository(followUpCheckoutDescription);
  onTestFinished(() => checkout.cleanup());
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const changes = new CiFollowUpChanges(refresh);
  const server = await startInProcessAuthenticatedRead({
    install: (middlewares) =>
      installAuthenticatedReadMiddleware(
        middlewares,
        refresh,
        undefined,
        undefined,
        changes,
      ),
  });
  onTestFinished(() => server.close());
  routeOriginThroughHome(
    path.join(server.tempRoot, "home"),
    checkout.origin,
    source.repository,
  );
  const followUp = await openFollowUpRequest(checkout.revisions.landing);
  return {
    changes,
    publishedRevision: checkout.trunkSha,
    ...followUp,
    open: async (query: string) => {
      const url = streamUrl(
        { baseURL: server.origin, origin: server.origin },
        `&at=${checkout.revisions.landing}${query}`,
      );
      const response = await new Promise<IncomingMessage>((resolve, reject) => {
        get(url, { headers: { Origin: server.origin } }, resolve).once(
          "error",
          reject,
        );
      });
      onTestFinished(() => {
        response.destroy();
      });
      expect(response.headers["content-type"]).toMatch(/^text\/event-stream/);
      return framesOf(response);
    },
  };
}

async function* framesOf(response: IncomingMessage) {
  let bytes = "";
  for await (const chunk of response.setEncoding("utf8")) {
    bytes += String(chunk);
    let divider = bytes.indexOf("\n\n");
    while (divider !== -1) {
      const frame = bytes.slice(0, divider);
      bytes = bytes.slice(divider + 2);
      divider = bytes.indexOf("\n\n");
      yield frame;
    }
  }
}

function followUpFrame(bytes: string | undefined) {
  expect(bytes).toMatch(/^event: ci-follow-ups\ndata: /);
  const data = bytes?.split("\n")[1]?.slice("data: ".length) ?? "null";
  return JSON.parse(data) as unknown;
}

test("an opted-in stream frames the project's snapshot before its changed cards", async () => {
  const { changes, key, open, request, publishedRevision } = await wireSetup();
  const frames = await open("&ciFollowUps=1");
  expect(
    followUpFrame((await frames.next()).value as string | undefined),
  ).toMatchObject({
    publishedRevision,
    cards: [request.outcome],
  });
  const outcome = {
    kind: "recovered",
    explanation: "Repeat recovered",
  } as const;

  await updateRepeat(
    key,
    (saved) => ({ ...saved, outcome }),
    undefined,
    (ledger) => {
      void changes.announce(source.id, ledger);
    },
  );

  for await (const frame of frames) {
    if (frame.startsWith("data: ")) continue;
    expect(followUpFrame(frame)).toMatchObject({
      publishedRevision,
      cards: [outcome],
    });
    return;
  }
  expect.unreachable("The open stream ended before the changed cards");
});

test("an unasked stream opens directly with a revision answer", async () => {
  const { open } = await wireSetup();
  const frames = await open("");
  expect((await frames.next()).value).toMatch(/^data: /);
});
