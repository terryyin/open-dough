// A page holding a published-session listing gets its changes, or that it is
// unchanged, and only against an answer to the same question.
import { expect, onTestFinished, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { publishMain } from "../../test-support/committedOriginRepo.ts";
import { boundaryFor, contentToken } from "../support/heldBoardReads.ts";
import {
  advancingListings,
  filesOf,
  naming,
  recordPath,
} from "../support/publishedSessionListings.ts";

test("session edits omit removed records, replace changed data, and refuse foreign or unavailable baselines", async () => {
  const one = makeMe.aSessionRecord
    .identifiedBy("11111111-cafe-4000-8000-112233445566")
    .forStory("SEED-1#shown")
    .please();
  const two = makeMe.aSessionRecord
    .identifiedBy("22222222-cafe-4000-8000-112233445566")
    .forStory("SEED-1#shown")
    .please();
  const three = makeMe.aSessionRecord
    .identifiedBy("33333333-cafe-4000-8000-112233445566")
    .forStory("SEED-1#shown")
    .please();
  const edited = makeMe.aSessionRecord
    .identifiedBy(two.sessionId)
    .forStory("SEED-1#shown")
    .sharingCheckout()
    .please();
  const { origin, revisions, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("first", { files: filesOf(one, two, three) })
      .withRevision("next", {
        remove: [recordPath(one)],
        files: filesOf(edited),
      })
      .withBranch("main", "first")
      .please(),
  );
  onTestFinished(cleanup);
  const { read, verify, route } = await boundaryFor(origin);
  const listing = (revision: string, base?: string, project?: string) =>
    read(
      `&revision=${revision}&sessions=published&${naming(["SEED-1#shown"], project)}`,
      base,
      project,
    );
  await verify(revisions.first);
  const base = contentToken(await listing(revisions.first));
  publishMain(origin, revisions.next);
  await verify(revisions.next);
  const changed = await listing(revisions.next, base);
  expect(contentToken(changed)).not.toBe(base);
  expect(JSON.parse(changed.body)).toEqual({
    revision: revisions.next,
    base,
    count: 2,
    order: [edited, [2, 1]],
  });

  const other = makeMe.aPublishedSource.pygardon.please();
  route(other.repository);
  await verify(revisions.next, other.id);
  const foreign = await listing(revisions.next, base, other.id);
  const missing = await listing(revisions.next, "0".repeat(64));
  for (const full of [foreign, missing])
    expect(JSON.parse(full.body)).toEqual({
      revision: revisions.next,
      sessions: [edited, three],
    });
});

// Two published stories, then another session of the shown one.
async function listingsOfNamedStories() {
  const published = (first: string, story: string) =>
    makeMe.aSessionRecord
      .identifiedBy(`${first.repeat(8)}-cafe-4000-8000-112233445566`)
      .forExecutionOf(story)
      .please();
  const kept = published("1", "SEED-1#shown");
  const elsewhere = published("2", "SEED-2#elsewhere");
  const added = published("3", "SEED-1#shown");
  const { revisions, advance, listing } = await advancingListings(
    filesOf(kept, elsewhere),
    filesOf(added),
  );
  return {
    records: { kept, elsewhere, added },
    revisions,
    advance,
    listing: async (
      revision: string,
      stories: readonly string[],
      base?: string,
    ) => {
      const response = await listing(revision, stories, base);
      return {
        token: contentToken(response),
        body: JSON.parse(response.body) as unknown,
      };
    },
  };
}

test("a held listing of named stories gets their changes, or that they are unchanged", async () => {
  const { records, revisions, advance, listing } =
    await listingsOfNamedStories();
  const shown = await listing(revisions.first, ["SEED-1#shown"]);
  const other = await listing(revisions.first, ["SEED-2#elsewhere"]);
  expect(shown.body).toEqual({
    revision: revisions.first,
    sessions: [records.kept],
  });

  await advance();
  const changed = await listing(revisions.next, ["SEED-1#shown"], shown.token);
  expect(changed.body).toEqual({
    revision: revisions.next,
    base: shown.token,
    count: 2,
    order: [[0, 1], records.added],
  });
  const unchanged = await listing(
    revisions.next,
    ["SEED-2#elsewhere"],
    other.token,
  );
  expect(unchanged.body).toEqual({
    revision: revisions.next,
    base: other.token,
  });
});

test("a held listing of named stories is no base for other stories", async () => {
  const { records, revisions, advance, listing } =
    await listingsOfNamedStories();
  const shown = await listing(revisions.first, ["SEED-1#shown"]);

  await advance();
  const both = ["SEED-1#shown", "SEED-2#elsewhere"];
  expect((await listing(revisions.next, both, shown.token)).body).toEqual({
    revision: revisions.next,
    sessions: [records.kept, records.elsewhere, records.added],
  });
  // Both stories have no records, so only the question tells them apart.
  const none = await listing(revisions.next, ["SEED-3#unpublished"]);
  expect(
    (await listing(revisions.next, ["SEED-4#unpublished"], none.token)).body,
  ).toEqual({ revision: revisions.next, sessions: [] });
});
