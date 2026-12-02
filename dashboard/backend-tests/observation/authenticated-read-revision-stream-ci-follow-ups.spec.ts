import { get, type IncomingMessage } from "node:http";
import path from "node:path";
import { expect, onTestFinished, test, vi, type Mock } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { installAuthenticatedReadMiddleware } from "../../server/authenticatedRead.ts";
import { CiFollowUpChanges } from "../../server/ciFollowUpChanges.ts";
import { updateRepeat } from "../../server/ciFollowUpRetention.ts";
import type { FollowUpLedger } from "../../server/ciFollowUpStore.ts";
import type { FollowUpRefresh } from "../../server/completedCiFollowUps.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { routeOriginThroughHome } from "../../test-support/support/fixtureOriginRoute.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { openFollowUpRequest } from "../support/ciFollowUpStreamFixture.ts";
import {
  followUpCheckoutDescription,
  source,
} from "../support/landedCiFollowUpReadingCase.ts";
import { streamUrl } from "./revisionStreamBoundary.ts";

// Holds the CI follow-up opening read's trunk demand until `release`. The
// held demand joins the stream's own shared trunk check once released.
function heldFollowUpRead(refresh: ProjectRefresh): {
  followUps: FollowUpRefresh;
  requested: Mock<() => void>;
  release: () => void;
} {
  const gate = { release: () => {} };
  const released = new Promise<void>((resolve) => {
    gate.release = resolve;
  });
  const requested = vi.fn<() => void>();
  const trunks = Object.create(refresh.trunks) as ProjectRefresh["trunks"];
  trunks.demand = async (...args) => {
    requested();
    await released;
    return refresh.trunks.demand(...args);
  };
  const followUps: FollowUpRefresh = { pinned: refresh.pinned, trunks };
  return {
    followUps,
    requested,
    release: () => {
      gate.release();
    },
  };
}

async function wireSetup({ held = false, notices = false } = {}) {
  const checkout = await materializeRepository(followUpCheckoutDescription);
  onTestFinished(() => checkout.cleanup());
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const hold = heldFollowUpRead(refresh);
  if (!held) hold.release();
  const changes = new CiFollowUpChanges(hold.followUps);
  const sessions = new MachineSessionObservation(
    () => Promise.resolve(makeMe.aMachineAnswer.please()),
    () => Promise.resolve(["open-dough"]),
    { waitMs: 30_000, reuseMs: 1_000 },
  );
  onTestFinished(() => {
    sessions.closeRevisionDelivery();
  });
  const server = await startInProcessAuthenticatedRead({
    install: (middlewares) =>
      installAuthenticatedReadMiddleware(
        middlewares,
        refresh,
        undefined,
        notices ? sessions.subscribeRevision : undefined,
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
    hold,
    sessions,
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
  let first = (await frames.next()).value as string | undefined;
  while (first?.startsWith("data: ")) {
    first = (await frames.next()).value as string | undefined;
  }
  expect(followUpFrame(first)).toMatchObject({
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

test("an opted-in stream answers its revision and session notice while the follow-up snapshot is held, then frames the snapshot", async () => {
  const { hold, open, request, publishedRevision, sessions } = await wireSetup({
    held: true,
    notices: true,
  });
  const frames = await open("&ciFollowUps=1");
  const shown = await sessions.observed(new AbortController().signal);
  const machine = `event: machine-sessions-revision\ndata: ${JSON.stringify({ revision: shown.revision })}`;
  const beforeRelease: string[] = [];
  while (
    !beforeRelease.includes(machine) ||
    !beforeRelease.some((frame) => frame.startsWith("data: "))
  ) {
    beforeRelease.push((await frames.next()).value as string);
  }
  expect(hold.requested).toHaveBeenCalled();
  expect(
    beforeRelease.some((frame) => frame.startsWith("event: ci-follow-ups")),
  ).toBe(false);

  hold.release();
  for await (const frame of frames) {
    if (!frame.startsWith("event: ci-follow-ups")) continue;
    expect(followUpFrame(frame)).toMatchObject({
      publishedRevision,
      cards: [request.outcome],
    });
    return;
  }
  expect.unreachable("The open stream ended before the follow-up snapshot");
});

test("a page leaving while the follow-up snapshot is held releases its follow-up subscription", async () => {
  const { changes, hold, key, open } = await wireSetup({ held: true });
  const frames = await open("&ciFollowUps=1");
  expect((await frames.next()).value).toMatch(/^data: /);
  expect(hold.requested).toHaveBeenCalledTimes(1);
  await frames.return(undefined);
  hold.release();
  const recorded = await new Promise<FollowUpLedger>((resolve) => {
    void updateRepeat(
      key,
      (saved) => ({
        ...saved,
        outcome: { kind: "recovered", explanation: "Repeat recovered" },
      }),
      undefined,
      resolve,
    );
  });
  // A remaining viewer would read the announced change's completions.
  await vi.waitFor(async () => {
    const reads = hold.requested.mock.calls.length;
    await changes.announce(source.id, recorded);
    expect(hold.requested).toHaveBeenCalledTimes(reads);
  });
});
