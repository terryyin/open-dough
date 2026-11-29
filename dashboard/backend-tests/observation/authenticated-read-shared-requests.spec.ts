// Simultaneous reads at the local authenticated read boundary
// (../../server/authenticatedRead.ts), in process over real HTTP with a real
// CLI `gh` answering from a fake GitHub: requests needing the same answer
// while it is outstanding share one call, each learning its own answer;
// distinct questions are asked apart; a refused shared call fails every
// waiter alike and the next request asks again. Coincidence is made by an
// event: GitHub's answer is held, the reads are sent, then a marker the
// boundary refuses without `gh`. Turns and arrival order of one process's
// calls: ./authenticated-read-request-turns.spec.ts; each answer's
// `Server-Timing`: ./authenticated-read-server-timing.spec.ts.

import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import type { RawResponse } from "../../test-support/support/rawHttp.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { untilReported } from "../../test-support/support/directedWait.ts";
import { intentSettingsText } from "../../test-support/support/intentSettingsFile.ts";
import { agentSettingsPath } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { everyRepository } from "../../test-support/support/fakeGitHub.ts";
import {
  answeredTogether,
  askedSince,
  commitTimeRead,
  isSharedCommitTime,
  otherSeedCommittedAt,
  otherSeedPath,
  readAt,
  servedHolding,
  sharedCommitTimesPublished,
  sharedSeedCommittedAt,
  sharedSeedPath,
  sharedSeedRead,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";

const publishWithIntent = () =>
  sharedCommitTimesPublished({
    [agentSettingsPath]: intentSettingsText(makeMe.intentSettings.please()),
  });
const intentLocations = (revision: string) =>
  `&revision=${revision}&intent=locations`;

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof servedHolding>[0];

beforeEach(async () => {
  boundary = await startInProcessAuthenticatedRead({
    ghTransport: "cli",
  });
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

test("two commit-time reads and an Intent read each share one upstream answer, and a kept answer is not asked again", async () => {
  const published = publishWithIntent();
  const holding = await servedHolding(server, () => true, undefined, published);
  const { revision } = holding;
  const sharedTime = commitTimeRead(revision);
  const otherTime = commitTimeRead(revision, otherSeedPath);
  const locations = intentLocations(revision);
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [sharedTime, sharedTime, otherTime, otherTime, locations, locations],
    3,
  );
  expect(statuses(answers)).toEqual([200, 200, 200, 200, 200, 200]);
  expect(bodyOf(answers[0] as RawResponse)).toMatchObject({
    committedAt: sharedSeedCommittedAt,
  });
  for (const pair of [0, 2, 4]) {
    expect(answers[pair + 1]?.body).toBe(answers[pair]?.body);
  }
  expect([...whileHeld].sort()).toEqual([
    `commit-list ${otherSeedPath}@${revision}`,
    `commit-list ${sharedSeedPath}@${revision}`,
    `content ${agentSettingsPath}@${revision}`,
  ]);

  const later = server.github.calls.length;
  expect((await readAt(server, sharedTime)).status).toBe(200);
  expect(askedSince(server, later)).toEqual([]);
});

test("reads differing in repository, revision, path, or kind are asked separately and answered for their own question", async () => {
  const older = sharedCommitTimesPublished();
  const feature = "features/shared.feature";
  const featureText = "Feature: shared reads\n";
  const featureCommittedAt = "2026-10-03T08:00:00.000Z";
  const settings = makeMe.intentSettings
    .withLocations(
      makeMe.anIntentLocation.at("features").ofKind("gherkin").please(),
    )
    .please();
  const published = sharedCommitTimesPublished(
    {
      [agentSettingsPath]: intentSettingsText(settings),
      [feature]: featureText,
    },
    { [feature]: new Date(featureCommittedAt) },
  );
  const { revision } = published;
  const other = makeMe.aPublishedSource.pygardon.please();
  server.github.serve(everyRepository, older);
  await verifyPublishedBacklog(server, older.revision);
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision, other.id);
  await verifyPublishedBacklog(server, revision);
  // Resolve the admission inputs before holding the two GitHub reads of the
  // same Intent-only path.
  const otherSeed = new URLSearchParams({ revision, path: otherSeedPath });
  for (const query of [
    sharedSeedRead(revision),
    `&${otherSeed.toString()}`,
    intentLocations(revision),
  ]) {
    expect((await readAt(server, query)).status).toBe(200);
  }
  const detail = new URLSearchParams({ revision, path: feature });
  const holding = await servedHolding(server, () => true, undefined, published);
  const { answers } = await answeredTogether(
    server,
    holding,
    [
      { source: other.id, query: commitTimeRead(revision) },
      commitTimeRead(older.revision),
      commitTimeRead(revision),
      commitTimeRead(revision, otherSeedPath),
      commitTimeRead(revision, feature),
      `&${detail.toString()}`,
    ],
    6,
  );
  expect(statuses(answers)).toEqual([200, 200, 200, 200, 200, 200]);
  expect(answers.map(bodyOf)).toMatchObject([
    { revision, path: sharedSeedPath, committedAt: sharedSeedCommittedAt },
    {
      revision: older.revision,
      path: sharedSeedPath,
      committedAt: sharedSeedCommittedAt,
    },
    { revision, path: sharedSeedPath, committedAt: sharedSeedCommittedAt },
    { revision, path: otherSeedPath, committedAt: otherSeedCommittedAt },
    { revision, path: feature, committedAt: featureCommittedAt },
    { revision, path: feature, text: featureText },
  ]);
  const ours = (asked: string) => `terryyin/open-dough ${asked}`;
  const asked = askedSince(server, holding.before, true);
  expect(asked.sort()).toEqual(
    [
      `${other.repository} commit-list ${sharedSeedPath}@${revision}`,
      ours(`commit-list ${sharedSeedPath}@${older.revision}`),
      ours(`commit-list ${sharedSeedPath}@${revision}`),
      ours(`commit-list ${otherSeedPath}@${revision}`),
      ours(`commit-list ${feature}@${revision}`),
      ours(`content ${feature}@${revision}`),
    ].sort(),
  );
});

test("two requests waiting on a refused read both report the refusal, and the next request asks again and is answered", async () => {
  const holding = await servedHolding(
    server,
    isSharedCommitTime,
    httpErrorAnswer(500),
  );
  const { revision } = holding;
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [commitTimeRead(revision), commitTimeRead(revision)],
    1,
  );
  expect(whileHeld).toEqual([`commit-list ${sharedSeedPath}@${revision}`]);
  expect(statuses(answers)).toEqual([502, 502]);
  expect(bodyOf(answers[0] as RawResponse)).toEqual({
    error: `GitHub answered HTTP 500 to the local GitHub CLI while reading the last commit of ${sharedSeedPath} at ${revision}.`,
    recovery: "transient",
  });
  expect(answers[1]?.body).toBe(answers[0]?.body);

  const next = await readAt(server, commitTimeRead(revision));
  expect(bodyOf(next)).toMatchObject({ committedAt: sharedSeedCommittedAt });
  expect(askedSince(server, holding.before)).toEqual([
    `commit-list ${sharedSeedPath}@${revision}`,
    `commit-list ${sharedSeedPath}@${revision}`,
  ]);
});

test("two readers of the same history both get the wait GitHub directed, and the next reader after it asks again", async () => {
  const holding = await servedHolding(
    server,
    isSharedCommitTime,
    rateLimitedAnswer(429, { "Retry-After": "2" }),
  );
  const { revision } = holding;
  const history = commitTimeRead(revision);
  const askedHistory = `commit-list ${sharedSeedPath}@${revision}`;
  const { answers, whileHeld } = await answeredTogether(
    server,
    holding,
    [history, history],
    1,
  );
  const answeredAt = Date.now();
  expect(whileHeld).toEqual([askedHistory]);
  const waited = {
    error: `GitHub limited the rate of the local GitHub CLI's requests (HTTP 429) while reading the last commit of ${sharedSeedPath} at ${revision}. GitHub asked to wait 2 seconds before asking again.`,
    retryAfterSeconds: 2,
  };
  expect(answers.map(({ status }) => status)).toEqual([502, 502]);
  expect(answers.map(bodyOf)).toEqual([waited, waited]);

  // The next client read waits for the time GitHub reported.
  await untilReported(answeredAt, waited.retryAfterSeconds);
  const next = await readAt(server, history);
  expect(next.status).toBe(200);
  expect(JSON.parse(next.body)).toMatchObject({
    revision,
    committedAt: sharedSeedCommittedAt,
  });
  expect(askedSince(server, holding.before)).toEqual([
    askedHistory,
    askedHistory,
  ]);
});
