// The page's one owner of published sessions: which changes ask for them
// again, what each read names, and what stays known meanwhile.
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { publishedSessionRecordSchema } from "../../src/publishedSessionRecord.ts";
import { ReadProblem } from "../../src/readProblem.ts";
import { storyHistoryKey } from "../../src/sessionHistory.ts";
import { shownPublishedSessions } from "../../src/shownPublishedSessions.ts";
import { publishedListing } from "./published-listing-supply.ts";

const project = makeMe.aPublishedSource.openDough.please();
const first = "1".repeat(40);
const next = "2".repeat(40);
const record = publishedSessionRecordSchema.parse(
  makeMe.aSessionRecord.forStory("SEED-1#shown").please(),
);
const needOf = (identity: string, source: PublishedSource = project) => ({
  keys: new Set([storyHistoryKey(source.id, identity)]),
  latest: 0,
});
// Each snapshot read has its own time, as a page's has.
const snapshot = (revision: string, source: PublishedSource = project) => ({
  source,
  revision,
  retrievedAt: new Date(),
});

function following() {
  const listing = publishedListing([record]);
  const owner = shownPublishedSessions(listing.list);
  onTestFinished(owner.follow(vi.fn()));
  return { listing, owner };
}

const sessionsOf = (owner: ReturnType<typeof shownPublishedSessions>) =>
  owner.known().held?.sessions;

test("a read a rate limit withheld is asked again once the limit is over", async () => {
  const { listing, owner } = following();
  const settle = listing.hold();
  owner.state(needOf("SEED-1#shown"));
  const shown = snapshot(first);
  owner.show(shown, true);
  settle(
    new ReadProblem("Limited.", {
      reading: "the published sessions",
      resumesAt: new Date(Date.now() + 60_000),
    }),
  );
  owner.show(shown, false);
  await expect.poll(() => owner.known().failed?.gap.status).toBe("unavailable");
  expect(listing.asks).toHaveLength(1);

  owner.show(shown, true);

  await expect.poll(() => sessionsOf(owner)).toEqual([record]);
  expect(owner.known().failed).toBeUndefined();
  expect(listing.asks).toHaveLength(2);
});

test("a failed read is asked again with the next read of the same revision, and only then", async () => {
  const { listing, owner } = following();
  const settle = listing.hold();
  owner.state(needOf("SEED-1#shown"));
  const shown = snapshot(first);
  owner.show(shown, true);
  settle(new ReadProblem("Refused."));
  await expect.poll(() => owner.known().failed).toBeDefined();
  owner.show(shown, true);
  expect(listing.asks).toHaveLength(1);

  owner.show(snapshot(first), true);

  await expect.poll(() => sessionsOf(owner)).toEqual([record]);
});

test("the next read names only the stories still needed, and a held revision is not read again", async () => {
  const { listing, owner } = following();
  owner.state(needOf("SEED-1#shown"));
  const drop = owner.state(needOf("SEED-2#older"));
  owner.show(snapshot(first), true);
  await expect.poll(() => sessionsOf(owner)).toEqual([record]);
  drop();
  owner.show(snapshot(first), true);
  expect(listing.asks).toEqual([{ revision: first, names: 2 }]);

  owner.show(snapshot(next), true);

  expect(listing.asks.at(-1)).toEqual({ revision: next, names: 1 });
  expect(listing.asks).toHaveLength(2);
});

test("a failed read of a further story keeps the sessions shown at that revision, and one of a newer revision leaves none", async () => {
  const { listing, owner } = following();
  owner.state(needOf("SEED-1#shown"));
  owner.show(snapshot(first), true);
  await expect.poll(() => sessionsOf(owner)).toEqual([record]);
  const failFurther = listing.hold();
  owner.state(needOf("SEED-2#older"));
  await expect.poll(() => listing.asks).toHaveLength(2);
  failFurther(new ReadProblem("Refused."));
  await expect.poll(() => owner.known().failed).toBeDefined();
  expect(sessionsOf(owner)).toEqual([record]);

  const failNewer = listing.hold();
  owner.show(snapshot(next), true);
  expect(sessionsOf(owner)).toEqual([record]);
  failNewer(new ReadProblem("Refused."));

  await expect.poll(() => sessionsOf(owner)).toBeUndefined();
});

test("an answer for a project the page left changes nothing", async () => {
  const { listing, owner } = following();
  const other = makeMe.aPublishedSource.pygardon.please();
  const settle = listing.hold();
  const drop = owner.state(needOf("SEED-1#shown"));
  owner.show(snapshot(first), true);
  drop();
  owner.state(needOf("SEED-1#shown", other));
  owner.show(snapshot(first, other), true);
  settle();

  await expect
    .poll(() => owner.known().held?.snapshot.source.id)
    .toBe(other.id);
  expect(listing.asks).toHaveLength(2);
});
