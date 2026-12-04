// A Board opening's cards GET and stream snapshot at one verified pin share
// the in-flight published completion lookup of their mounted refresh; each
// renders its own retained ledger, one leaving keeps the other's answer, and
// a failed lookup is not reused.
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import {
  changeFollowUps,
  followUpKey,
  readFollowUps,
  type FollowUpLedger,
} from "../../server/ciFollowUpStore.ts";
import {
  CompletionLookups,
  completionLookupsOf,
  publishedCompletions,
} from "../../server/sharedCompletionLookups.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { secondIdentity } from "../support/landedCiFollowUpSecondIdentity.ts";
import {
  buildAt,
  endpointIdentity,
  openFollowUpCheckout,
  recoveredRequest,
  source,
  target,
} from "../support/landedCiFollowUpReadingCase.ts";

const entryAt = (revision: string, identity: string) =>
  makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      identity,
      revision,
      target,
      eligible: true,
      receipts: ["72000000-0000-4000-8000-000000000072"],
      request: recoveredRequest(
        revision,
        buildAt(revision, 72, "2026-11-10T07:00:00.000Z", 120_000),
        buildAt(revision, 72, "2026-11-10T07:05:00.000Z", 100_000, 2),
        [],
      ),
    })
    .please();

// The retained ledger the GET reads, and the stream's own copy whose
// endpoint landing reports a changed outcome for the same identities.
async function retainedLedgers() {
  const { landing, secondDone } = (await openFollowUpCheckout()).revisions;
  await changeFollowUps(() => ({
    landings: Object.fromEntries(
      [
        entryAt(landing, endpointIdentity),
        entryAt(secondDone, secondIdentity),
      ].map((entry) => [
        followUpKey(source.id, { target, revision: entry.revision }),
        entry,
      ]),
    ),
  }));
  const read = await readFollowUps();
  if (read.kind !== "document") throw new Error("ledger unreadable");
  const changed = structuredClone<FollowUpLedger>(read.document);
  const key = followUpKey(source.id, { target, revision: landing });
  const request = changed.landings[key]?.request;
  if (request === undefined) throw new Error("landing unretained");
  request.outcome.explanation = "Changed retained outcome";
  return { get: read.document, stream: changed, landing };
}

// Mounts lookups on a fresh refresh whose every lookup waits for `release`
// (or fails with `failing`), counting each reader joining, each lookup start
// and its signal.
function heldLookups() {
  const refresh = caseRefresh();
  const started: AbortSignal[] = [];
  const gate = { release: () => {}, failing: false, joined: 0 };
  const lookups = new CompletionLookups(
    async (lookupSource, review, identities, signal) => {
      started.push(signal);
      await new Promise<void>((resolve) => {
        gate.release = resolve;
      });
      if (gate.failing) throw new Error("history unreadable");
      return publishedCompletions(lookupSource, review, identities, signal);
    },
  );
  const waitFor = lookups.waitFor.bind(lookups);
  lookups.waitFor = (...args) => {
    gate.joined += 1;
    return waitFor(...args);
  };
  completionLookupsOf(refresh, lookups);
  return { refresh, started, gate };
}

const stoppedAtFinish = () => {
  const stopped = new AbortController();
  onTestFinished(() => {
    stopped.abort();
  });
  return stopped;
};

const revisions = (answer: Awaited<ReturnType<typeof followUpAnswer>>) =>
  answer.cards.map(({ revision }) => revision);

const explanations = (answer: Awaited<ReturnType<typeof followUpAnswer>>) =>
  answer.cards.map(({ identity, explanation }) => ({ identity, explanation }));

test("an overlapping GET and stream snapshot share one lookup and each renders its own ledger", async () => {
  const ledgers = await retainedLedgers();
  const { refresh, started, gate } = heldLookups();
  const signal = stoppedAtFinish().signal;

  const get = followUpAnswer(source, ledgers.get, refresh, signal);
  const stream = followUpAnswer(source, ledgers.stream, refresh, signal);
  await expect.poll(() => gate.joined).toBe(2);
  gate.release();

  expect(explanations(await get)).toContainEqual({
    identity: endpointIdentity,
    explanation: expect.not.stringMatching(/^Changed/) as string,
  });
  expect(explanations(await stream)).toContainEqual({
    identity: endpointIdentity,
    explanation: "Changed retained outcome",
  });
  expect(started).toHaveLength(1);
});

test("one waiter leaving keeps the shared lookup for the other; the last departure aborts it", async () => {
  const ledgers = await retainedLedgers();
  const { refresh, started, gate } = heldLookups();
  const leaving = stoppedAtFinish();
  const staying = stoppedAtFinish();

  const left = followUpAnswer(source, ledgers.get, refresh, leaving.signal);
  const kept = followUpAnswer(source, ledgers.stream, refresh, staying.signal);
  await expect.poll(() => gate.joined).toBe(2);
  leaving.abort();
  await expect(left).rejects.toBeDefined();
  expect(started[0]?.aborted).toBe(false);
  gate.release();
  expect(revisions(await kept)).toContain(ledgers.landing);

  const last = followUpAnswer(source, ledgers.get, refresh, staying.signal);
  const ending = stoppedAtFinish();
  const alone = followUpAnswer(source, ledgers.get, refresh, ending.signal);
  void last.catch(() => undefined);
  await expect.poll(() => gate.joined).toBe(4);
  ending.abort();
  await expect(alone).rejects.toBeDefined();
  expect(started[1]?.aborted).toBe(false);
  staying.abort();
  await expect(last).rejects.toBeDefined();
  expect(started[1]?.aborted).toBe(true);
});

test("a failed shared lookup fails its readers and the next reader looks up again", async () => {
  const ledgers = await retainedLedgers();
  const { refresh, started, gate } = heldLookups();
  const signal = stoppedAtFinish().signal;
  gate.failing = true;

  const failed = followUpAnswer(source, ledgers.get, refresh, signal);
  await expect.poll(() => started.length).toBe(1);
  gate.release();
  await expect(failed).rejects.toThrow("history unreadable");

  gate.failing = false;
  const retried = followUpAnswer(source, ledgers.get, refresh, signal);
  await expect.poll(() => started.length).toBe(2);
  gate.release();
  expect(revisions(await retried)).toContain(ledgers.landing);
});
