// An explicit historical session review, routed through the review endpoint,
// opens a pruned record's selected range at the pin its session history
// answered, with the record's own story or none, through the one
// recorded-pair comparison current session reviews answer.
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { launchExactReads } from "../../server/launchExactReads.ts";
import { performPublishedSessionHistoryRead } from "../../server/publishedSessionHistoryRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { storyReview } from "../../server/storyReview.ts";
import { reviewInput } from "../../server/storyReviewInput.ts";
import {
  storyReviewEndpoint,
  type StoryReview,
} from "../../src/storyReviewContract.ts";
import {
  aPrunedTwoRangeSession,
  now,
} from "../support/prunedSessionHistoryCase.ts";

type Opened = Awaited<ReturnType<typeof aPrunedTwoRangeSession>>;

const signal = () => new AbortController().signal;

// The pin the project's first session history page answers, holding the
// opened record.
async function historyPin({ source, record }: Opened) {
  const read = parseRequestedRead(new URLSearchParams({ sessions: "history" }));
  if (read.kind !== "published-session-history")
    throw new Error(`Expected a session history read: ${read.kind}`);
  const outcome = await performPublishedSessionHistoryRead(
    source,
    read,
    new ProjectRefresh(),
    signal(),
    now,
  );
  if (outcome.kind !== "answered" || !("sessionHistory" in outcome.answer))
    throw new Error("Expected a session history answer.");
  const history = outcome.answer.sessionHistory;
  if (history.kind !== "answered") throw new Error(history.reason);
  expect(history.sessions).toContainEqual(record);
  return history.pin;
}

const admittedReview = async (query: Record<string, string>) => {
  const read = launchExactReads.get(storyReviewEndpoint);
  if (read === undefined) throw new Error("The review is not routed.");
  const admitted = await read(
    new URL(`http://local${storyReviewEndpoint}?${new URLSearchParams(query)}`),
  );
  if (admitted.kind !== "story-review")
    throw new Error(`Expected a review read: ${admitted.kind}`);
  return admitted;
};

const routed = async (query: Record<string, string>) => {
  const admitted = await admittedReview(query);
  const refresh = new ProjectRefresh();
  return storyReview(
    await reviewInput(admitted.read, signal(), refresh),
    signal(),
    { refresh },
  );
};

const reviewOf = (
  opened: Opened,
  pin: string,
  query: Record<string, string> = {},
) =>
  routed({
    source: "open-dough",
    recovered: opened.record.sessionId,
    pin,
    ...query,
  });

const pathsOf = (answer: StoryReview) =>
  "files" in answer ? answer.files.map((file) => file.path) : answer;

test("a linked pruned session's ranges, opened at its history's pin, carry only their own recorded files", async () => {
  const opened = await aPrunedTwoRangeSession((record) =>
    record.forStory("SEED-418#recover"),
  );
  const pin = await historyPin(opened);

  const first = await reviewOf(opened, pin);
  const second = await reviewOf(opened, pin, { run: "1" });

  expect(first).toMatchObject({
    kind: "published-session",
    session: { story: "SEED-418#recover" },
    ranges: 2,
    selectedRun: "0",
    baseline: opened.first.base,
    tree: opened.first.candidate,
  });
  expect(pathsOf(first)).toEqual(["first.md"]);
  expect(second).toMatchObject({
    selectedRun: "1",
    baseline: opened.second.base,
    tree: opened.second.candidate,
  });
  expect(pathsOf(second)).toEqual(["second.md"]);
});

test("a standalone pruned session answers the same comparison with no story", async () => {
  const opened = await aPrunedTwoRangeSession();
  const pin = await historyPin(opened);

  const review = await reviewOf(opened, pin);

  expect(review).toMatchObject({ kind: "published-session" });
  expect("session" in review && review.session).not.toHaveProperty("story");
  expect(pathsOf(review)).toEqual(["first.md"]);
});

test("a pruned range recorded in a shared checkout stays uncertain, apart from its unshared range", async () => {
  const opened = await aPrunedTwoRangeSession((record) =>
    record.sharingCheckout(),
  );
  const pin = await historyPin(opened);

  const unshared = await reviewOf(opened, pin);
  const shared = await reviewOf(opened, pin, { run: "1" });

  expect("session" in unshared && unshared.session).not.toHaveProperty(
    "shared",
  );
  expect(shared).toMatchObject({ session: { shared: true } });
});

test("refuses a session or range the recovered history does not hold", async () => {
  const opened = await aPrunedTwoRangeSession();
  const pin = await historyPin(opened);

  await expect(
    reviewOf(opened, pin, { recovered: randomUUID() }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(reviewOf(opened, pin, { run: "2" })).rejects.toMatchObject({
    status: 409,
  });
});

test("a pin the Review repository lacks answers the review as unavailable", async () => {
  const opened = await aPrunedTwoRangeSession();
  await historyPin(opened);

  expect(await reviewOf(opened, "c".repeat(40))).toMatchObject({
    kind: "landing-unavailable",
  });
});

for (const scope of [
  { identity: "SEED-418#recover" },
  { repository: "/elsewhere" },
  { published: randomUUID() },
])
  test(`refuses caller-supplied ${Object.keys(scope).join()} scope on a historical read`, async () => {
    await expect(
      admittedReview({
        source: "open-dough",
        recovered: randomUUID(),
        pin: "c".repeat(40),
        ...scope,
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
