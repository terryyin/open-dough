// Real HTTP callers join an outstanding account lookup. Distinct questions
// keep their own answers, and an unsuccessful shared call can be tried again.

import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  authenticatedAvatarEndpoint,
  readingAdditionAt,
} from "../../src/authenticatedReadRules.ts";
import {
  avatarPathsRead,
  avatarPng,
  avatarsAt,
} from "../../test-support/avatarAnswers.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { untilReported } from "../../test-support/support/directedWait.ts";
import { everyRepository } from "../../test-support/support/fakeGitHub.ts";
import { holdingAnswer } from "../../test-support/support/heldGitHubAnswer.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import {
  rawRequest,
  type RawResponse,
} from "../../test-support/support/rawHttp.ts";
import {
  allocationRequestsSince,
  sharedAllocationsPublished,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  answeredTogether,
  askedSince,
  readAt,
  servedHolding,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";
import { withRestoredEnv } from "../../test-support/support/testEnv.ts";

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof servedHolding>[0];
let fixture: Awaited<ReturnType<typeof sharedAllocationsPublished>>;

beforeEach(async () => {
  fixture = await sharedAllocationsPublished();
  onTestFinished(fixture.cleanup);
  boundary = await startInProcessAuthenticatedRead({ ghTransport: "cli" });
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
});

afterEach(async () => {
  await boundary.close();
});

const statuses = (answers: readonly RawResponse[]) =>
  answers.map(({ status }) => status);
const bodyOf = ({ body }: RawResponse) => JSON.parse(body) as unknown;

test("two allocations each share one outstanding account lookup, and kept answers need no further lookup", async () => {
  const { shared, other, published } = fixture;
  const holding = await servedHolding(
    server,
    (request) => shared.matches(request) || other.matches(request),
    undefined,
    published,
  );
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [shared.query, shared.query, other.query, other.query],
    2,
  );
  expect(statuses(answers)).toEqual([200, 200, 200, 200]);
  expect(answers.map(bodyOf)).toEqual([
    shared.answer,
    shared.answer,
    other.answer,
    other.answer,
  ]);
  expect(whileHeld).toEqual(["commit", "commit"]);
  expect(allocationRequestsSince(server, holding.before).sort()).toEqual(
    [shared.asked, other.asked].sort(),
  );

  const later = server.github.calls.length;
  expect(bodyOf(await readAt(server, shared.query))).toEqual(shared.answer);
  expect(askedSince(server, later)).toEqual([]);
});

test("repository, revision, path, and kind retain their own answers even when an adding commit is shared", async () => {
  const older = await sharedAllocationsPublished("Earlier allocations");
  onTestFinished(older.cleanup);
  const { revision, shared, other, published } = fixture;
  const anotherSource = makeMe.aPublishedSource.pygardon.please();
  server.github.serve(everyRepository, older.published);
  await verifyPublishedBacklog(server, older.revision);
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision, anotherSource.id);
  await verifyPublishedBacklog(server, revision);

  const held = holdingAnswer(
    keepingOrigin(
      (call) =>
        older.shared.matches(call.request)
          ? older.published(call)
          : published(call),
      published,
    ),
    ({ kind }) => kind === "commit",
  );
  server.github.serve(everyRepository, held.answer);
  const before = server.github.calls.length;

  const png = avatarPng(4);
  server.github.serveAvatars(avatarsAt({ "/u/1": png }));
  onTestFinished(
    withRestoredEnv({
      DOUGH_AVATAR_ORIGIN: server.github.url.replace(/\/$/, ""),
    }),
  );
  const avatarParams = new URLSearchParams({
    source: "open-dough",
    revision,
    path: shared.path,
  });
  const avatar = rawRequest({
    url: `${server.baseURL}${authenticatedAvatarEndpoint}?${avatarParams.toString()}`,
    headers: { Origin: server.origin },
  });
  const { answers, whileHeld } = await answeredTogether(
    server,
    { release: held.release, before },
    [
      { source: anotherSource.id, query: shared.query },
      older.shared.query,
      shared.query,
      other.query,
    ],
    4,
  );
  expect(statuses(answers)).toEqual([200, 200, 200, 200]);
  expect(answers.map(bodyOf)).toEqual([
    shared.answer,
    older.shared.answer,
    shared.answer,
    other.answer,
  ]);
  expect(whileHeld).toEqual(["commit", "commit", "commit", "commit"]);
  const image = await avatar;
  expect(image.status, image.body).toBe(200);
  expect(image.headers["content-type"]).toBe(png.contentType);
  expect(image.raw).toEqual(png.body);
  expect(avatarPathsRead(server.github.avatarReads)).toEqual(["/u/1"]);
  const ours = makeMe.aPublishedSource.openDough.please();
  expect(allocationRequestsSince(server, before, true).sort()).toEqual(
    [
      `${anotherSource.repository} ${shared.asked}`,
      ...[older.shared, shared, other].map(
        (each) => `${ours.repository} ${each.asked}`,
      ),
    ].sort(),
  );
});

test("two requests waiting on a refused lookup both report the refusal, and the next request asks again and is answered", async () => {
  const { revision, shared, published } = fixture;
  const holding = await servedHolding(
    server,
    shared.matches,
    httpErrorAnswer(500),
    published,
  );
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [shared.query, shared.query],
    1,
  );
  expect(whileHeld).toEqual(["commit"]);
  expect(statuses(answers)).toEqual([502, 502]);
  const refused = {
    error: `GitHub answered HTTP 500 to the local GitHub CLI while reading ${readingAdditionAt(shared.path, revision)}.`,
    recovery: "transient",
  };
  expect(answers.map(bodyOf)).toEqual([refused, refused]);

  const next = await readAt(server, shared.query);
  expect(next.status).toBe(200);
  expect(bodyOf(next)).toEqual(shared.answer);
  expect(allocationRequestsSince(server, holding.before)).toEqual([
    shared.asked,
    shared.asked,
  ]);
});

test("two readers of the same account both get the wait GitHub directed, and the next reader after it asks again", async () => {
  const { revision, shared, published } = fixture;
  const holding = await servedHolding(
    server,
    shared.matches,
    rateLimitedAnswer(429, { "Retry-After": "2" }),
    published,
  );
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [shared.query, shared.query],
    1,
  );
  const answeredAt = Date.now();
  expect(whileHeld).toEqual(["commit"]);
  const waited = {
    error: `GitHub limited the rate of the local GitHub CLI's requests (HTTP 429) while reading ${readingAdditionAt(shared.path, revision)}. GitHub asked to wait 2 seconds before asking again.`,
    retryAfterSeconds: 2,
  };
  expect(statuses(answers)).toEqual([502, 502]);
  expect(answers.map(bodyOf)).toEqual([waited, waited]);

  await untilReported(answeredAt, waited.retryAfterSeconds);
  const next = await readAt(server, shared.query);
  expect(next.status).toBe(200);
  expect(bodyOf(next)).toEqual(shared.answer);
  expect(allocationRequestsSince(server, holding.before)).toEqual([
    shared.asked,
    shared.asked,
  ]);
});
