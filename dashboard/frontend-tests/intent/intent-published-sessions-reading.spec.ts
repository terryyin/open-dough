// Intent reads the published sessions of the story it shows: until they are
// read, Review scope says so beside the whole story and the file header offers
// no Follow up; a failed read leaves the whole story to review.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { ReadProblem } from "../../src/readProblem.ts";
import { publishedListing } from "../sessions/published-listing-supply.ts";
import {
  executionName,
  intentStoryCompare,
} from "./intent-story-compare-page.ts";
import {
  doneIdentity,
  openDoneStoryComparison,
  publishedCompletion,
} from "./intent-story-compare-stories.ts";

const execution = makeMe.aSessionRecord
  .forExecutionOf(doneIdentity)
  .closedAt(minutesAgo(60))
  .please();

async function openHeld() {
  const reviews: (string | undefined)[] = [];
  const listing = publishedListing([execution]);
  const settle = listing.hold();
  await openDoneStoryComparison({
    listPublishedSessions: listing.list,
    review: (query) => {
      reviews.push(query.published);
      return Promise.resolve(publishedCompletion());
    },
  });
  await expect.poll(() => listing.asks).toHaveLength(1);
  return { settle, listing, reviews, story: intentStoryCompare() };
}

test("Review scope says the story's sessions are being read while the whole story is compared, then lists them", async () => {
  const { settle, story } = await openHeld();

  await expect.poll(story.homeCountText).toBe("1 changed file");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    "Reading sessions…",
  ]);
  await expect
    .element(story.scopeOption("Reading sessions…"))
    .toHaveAttribute("aria-disabled", "true");

  settle();

  await expect
    .poll(story.scopeNames)
    .toEqual(["Whole story", executionName(execution)]);
});

test("a file's Follow up is offered once the story's sessions are read", async () => {
  const { settle, story } = await openHeld();
  await story.openFile("Added dashboard/tests/folder/a.spec.ts");
  const followUp = page
    .getByRole("main", { name: "Intent", exact: true })
    .getByRole("button", { name: /^Follow up / });
  await expect.poll(story.diffName).toContain("a.spec.ts");
  expect(followUp.query()).toBeNull();

  settle();

  await expect.element(followUp).toBeVisible();
});

test("the story's published session can be chosen once it is read, by one read of that story", async () => {
  const { settle, listing, reviews, story } = await openHeld();
  settle();

  await story.chooseScope(executionName(execution));
  await expect.poll(() => reviews.at(-1)).toBe(execution.sessionId);
  expect(listing.asks.map(({ names }) => names)).toEqual([1]);
});

test("a failed read leaves the whole story to review", async () => {
  const { settle, story } = await openHeld();
  settle(new ReadProblem("The origin listing failed."));

  await expect.poll(story.homeCountText).toBe("1 changed file");
  await expect.element(story.scope).not.toBeInTheDocument();
});
