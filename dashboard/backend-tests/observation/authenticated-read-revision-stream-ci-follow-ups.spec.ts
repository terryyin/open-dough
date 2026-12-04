import { get, type IncomingMessage } from "node:http";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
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

// Hold only the opening viewer's first demand; other viewers can receive updates.
function heldFollowUpRead(refresh: ProjectRefresh) {
  const requested = vi.fn<() => void>();
  const firstDemand = new Promise<void>((resolve) => {
    requested.mockImplementationOnce(resolve);
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const trunks = Object.create(refresh.trunks) as ProjectRefresh["trunks"];
  trunks.demand = async (...args) => {
    requested();
    if (requested.mock.calls.length === 1) await gate;
    return refresh.trunks.demand(...args);
  };
  const followUps: FollowUpRefresh = {
    pinned: refresh.pinned,
    trunks,
    completions: refresh.completions,
  };
  return { followUps, requested, firstDemand, release };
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
    announceRecovery: () =>
      updateRepeat(
        followUp.key,
        (saved) => ({ ...saved, outcome: recovered }),
        undefined,
        (ledger) => {
          void changes.announce(source.id, ledger);
        },
      ),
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

async function nextFollowUp(frames: ReturnType<typeof framesOf>) {
  let next = await frames.next();
  while (!next.done && next.value.startsWith("data: ")) {
    next = await frames.next();
  }
  if (next.done)
    throw new Error("The open stream ended before the follow-up cards");
  expect(next.value).toMatch(/^event: ci-follow-ups\ndata: /);
  return JSON.parse(
    next.value.slice("event: ci-follow-ups\ndata: ".length),
  ) as unknown;
}

const recovered = {
  kind: "recovered",
  explanation: "Repeat recovered",
} as const;

test("an opted-in stream frames the project's snapshot before its changed cards", async () => {
  const { announceRecovery, open, request, publishedRevision } =
    await wireSetup();
  const frames = await open("&ciFollowUps=1");
  expect(await nextFollowUp(frames)).toMatchObject({
    publishedRevision,
    cards: [request.outcome],
  });
  await announceRecovery();
  expect(await nextFollowUp(frames)).toMatchObject({
    publishedRevision,
    cards: [recovered],
  });
});

test("an update announced during the opening read follows that viewer's snapshot", async () => {
  const { announceRecovery, hold, open, request, publishedRevision } =
    await wireSetup({ held: true });
  const opening = await open("&ciFollowUps=1");
  await hold.firstDemand;
  const other = await open("&ciFollowUps=1");
  const snapshot = { publishedRevision, cards: [request.outcome] };
  const changed = { publishedRevision, cards: [recovered] };
  expect(await nextFollowUp(other)).toMatchObject(snapshot);
  await announceRecovery();
  expect(await nextFollowUp(other)).toMatchObject(changed);

  hold.release();
  expect([
    await nextFollowUp(opening),
    await nextFollowUp(opening),
  ]).toMatchObject([snapshot, changed]);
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
  expect(await nextFollowUp(frames)).toMatchObject({
    publishedRevision,
    cards: [request.outcome],
  });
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
        outcome: recovered,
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
