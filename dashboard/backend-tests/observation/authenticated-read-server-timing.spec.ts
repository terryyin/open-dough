// Each answer's `Server-Timing` (../../server/readTiming.ts) at the local
// authenticated read boundary (../../server/authenticatedRead.ts), in process
// over real HTTP with a real CLI `gh` answering from a fake GitHub: it names
// admission, `gh`, rest and total, attributing time to where the read spent
// it relative to events at GitHub. Sharing between simultaneous reads:
// ./authenticated-read-shared-requests.spec.ts.

import { afterAll, beforeAll, expect, onTestFinished, test } from "vitest";
import { execGh } from "../../server/ghRead.ts";
import { commitAnswer } from "../../test-support/originAnswers.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  everyRepository,
  type FakeGitHub,
} from "../../test-support/support/fakeGitHub.ts";
import { heldInTurn } from "../../test-support/support/heldGitHubAnswer.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import type { RawResponse } from "../../test-support/support/rawHttp.ts";
import {
  allocationRequestsSince,
  sharedAllocationsPublished,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  readAt,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";
import { trackOwnerAdmissions } from "./shared-request-owner-admission-probe.mjs";

const turns = 8;

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof readAt>[0] & { readonly github: FakeGitHub };

beforeAll(async () => {
  boundary = await startInProcessAuthenticatedRead({ ghTransport: "cli" });
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
});

afterAll(async () => {
  await boundary.close();
});

// One answer's `Server-Timing` metrics by name: whole milliseconds, and the
// description when it has one.
function serverTiming(
  answer: RawResponse,
): Readonly<Record<string, { readonly dur: number; readonly desc?: string }>> {
  const header = answer.headers["server-timing"];
  if (typeof header !== "string") {
    throw new Error("The answer carries no Server-Timing header.");
  }
  return Object.fromEntries(
    header.split(", ").map((metric) => {
      const [name = "", dur = "", desc] = metric.split(";");
      if (!/^dur=\d+$/.test(dur)) {
        throw new Error(`Not a Server-Timing metric: ${metric}`);
      }
      return [
        name,
        {
          dur: Number(dur.slice("dur=".length)),
          ...(desc !== undefined && {
            desc: desc.replace(/^desc="(.*)"$/, "$1"),
          }),
        },
      ];
    }),
  );
}

test("an answer's Server-Timing names admission, gh, rest and total: a held read spent the hold in gh, a queued one its wait in admission, and one answered from memory or refused spent neither", async () => {
  const { published, revision, shared, other, cleanup } =
    await sharedAllocationsPublished();
  onTestFinished(cleanup);
  const admission = trackOwnerAdmissions([other]);
  onTestFinished(admission.close);
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision);
  const busyShas = Array.from(Array(turns - 1).keys(), (index) =>
    String(index + 1).padStart(40, "0"),
  );
  const held = heldInTurn(
    (call) =>
      call.request.kind === "commit" && busyShas.includes(call.request.sha)
        ? Promise.resolve(commitAnswer(call.request.sha))
        : published(call),
    ({ kind }) => kind === "commit",
  );
  const arrivals: (() => void)[] = [];
  server.github.serve(
    everyRepository,
    keepingOrigin((call) => {
      const answer = held.answer(call);
      arrivals.shift()?.();
      return answer;
    }, published),
  );
  const arrival = () =>
    new Promise<void>((arrived) => {
      arrivals.push(arrived);
    });
  const before = server.github.calls.length;

  // The pinned read reaches GitHub first; seven calls of this process's own
  // take the remaining turns.
  let reaching = arrival();
  const atGitHub = readAt(server, shared.query);
  await reaching;
  const reachedAt = Date.now();
  const busy = [];
  for (const sha of busyShas) {
    reaching = arrival();
    busy.push(
      execGh(
        ["api", `repos/terryyin/open-dough/commits/${sha}`],
        new AbortController().signal,
      ),
    );
    await reaching;
  }
  const queued = readAt(server, other.query);
  await expect.poll(() => admission.count(other.sha)).toBe(1);
  // Answered while every turn is taken, with no `gh` call of its own.
  const refused = await readAt(server, "&revision=main");
  expect(refused.status).toBe(400);
  const queuedSince = Date.now();
  const fromMemory = await readAt(server, `&revision=${revision}`);
  expect(fromMemory.status).toBe(200);
  await expect.poll(() => Date.now() - queuedSince).toBeGreaterThan(0);
  const heldFor = Date.now() - reachedAt;
  const queuedFor = Date.now() - queuedSince;
  expect(server.github.calls.length - before).toBe(turns);

  reaching = arrival();
  held.releaseOldest();
  await reaching;
  held.releaseAll();
  const answers = await Promise.all([atGitHub, queued]);
  await Promise.all(busy);
  expect(answers.map(({ status }) => status)).toEqual([200, 200]);
  expect(answers.map(({ body }) => JSON.parse(body) as unknown)).toEqual([
    shared.answer,
    other.answer,
  ]);
  expect(allocationRequestsSince(server, before)).toEqual([
    shared.asked,
    ...busyShas.map((sha) => `commit ${sha}`),
    other.asked,
  ]);

  const [heldTiming, queuedTiming] = answers.map(serverTiming);
  for (const timing of [
    heldTiming,
    queuedTiming,
    serverTiming(refused),
    serverTiming(fromMemory),
  ]) {
    expect(Object.keys(timing ?? {})).toEqual([
      "admission",
      "gh",
      "rest",
      "total",
    ]);
    expect(timing?.["rest"]?.dur).toBeLessThanOrEqual(
      timing?.["total"]?.dur ?? 0,
    );
  }
  expect(heldTiming?.["gh"]?.desc).toBe("1 call");
  expect(heldTiming?.["gh"]?.dur).toBeGreaterThanOrEqual(heldFor);
  expect(heldTiming?.["total"]?.dur).toBeGreaterThanOrEqual(heldFor);
  expect(queuedTiming?.["gh"]?.desc).toBe("1 call");
  expect(queuedTiming?.["admission"]?.dur).toBeGreaterThanOrEqual(queuedFor);
  for (const unasked of [serverTiming(refused), serverTiming(fromMemory)]) {
    expect(unasked["admission"]).toEqual({ dur: 0 });
    expect(unasked["gh"]).toEqual({ dur: 0, desc: "0 calls" });
  }
});
