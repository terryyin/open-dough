// A chosen session shows what its record holds: each recorded run under the
// session, the shared-checkout warning in the comparison details, or, for a
// session known only from a launch here, that it published no comparison,
// named by its scope when chosen with the execution.
// The case's review answers, keyed by `published` and `run`, own the Git
// judgment.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { unpublishedAmongExplanation } from "../../src/storyReviewContract.ts";
import {
  intentStoryCompare,
  executionName,
} from "./intent-story-compare-page.ts";
import {
  doneIdentity,
  doneSource,
  openDoneStoryComparison,
  publishedCompletion,
} from "./intent-story-compare-stories.ts";

const execution = makeMe.aSessionRecord
  .forExecutionOf(doneIdentity)
  .closedAt(new Date(Date.now() - 3_600_000).toISOString())
  .please();
const executionScope = executionName(execution);
const firstRange = "Published range 1 of 2";
const secondRange = "Published range 2 of 2";
const range = (position: number, shared?: true) =>
  makeMe.aStoryReview
    .publishedSession({
      range: { position, of: 2 },
      ...(shared === undefined ? {} : { shared }),
    })
    .adding(`range-${String(position)}.txt`)
    .please();

const openWithExecution = (
  machine?: Parameters<typeof openDoneStoryComparison>[0]["machine"],
) => {
  const reads: string[] = [];
  const opened = openDoneStoryComparison({
    publishedSessions: [execution],
    ...(machine === undefined ? {} : { machine }),
    review: (query) => {
      if (query.published === undefined)
        return Promise.resolve(publishedCompletion());
      reads.push(query.published);
      return Promise.resolve(query.run === "1" ? range(2, true) : range(1));
    },
  });
  return { opened, reads };
};

test("a session that recorded two ranges offers both and shows the chosen one", async () => {
  const { opened } = openWithExecution();
  await opened;
  const story = intentStoryCompare();
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain("range-1.txt");
  await expect.element(story.scope).toHaveTextContent(executionScope);
  await expect
    .element(story.header.getByRole("radiogroup", { name: "Published ranges" }))
    .not.toBeInTheDocument();
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    executionScope,
    firstRange,
    secondRange,
  ]);

  await story.chooseScope(secondRange);
  await expect.poll(story.treeText).toContain("range-2.txt");
  expect(story.treeText()).not.toContain("range-1.txt");
  await expect.element(story.scope).toHaveTextContent(secondRange);
  await expect.element(story.scope).toHaveAttribute("aria-expanded", "false");

  await story.scope.click();
  const selected = story.scopeList.getByRole("option", { selected: true });
  expect(selected.elements().map((option) => option.textContent)).toEqual([
    secondRange,
  ]);
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain("range-1.txt");
  await expect.element(story.scope).toHaveTextContent(executionScope);
});

test("a chosen session's range 2 stays chosen with its tree after Refresh", async () => {
  const { opened, reads } = openWithExecution();
  await opened;
  const story = intentStoryCompare();
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain("range-1.txt");
  await story.chooseScope(secondRange);
  await expect.poll(story.treeText).toContain("range-2.txt");
  const before = reads.length;

  await story.refresh();
  await expect.poll(() => reads.length).toBeGreaterThan(before);
  await expect.poll(story.treeText).toContain("range-2.txt");
  expect(story.treeText()).not.toContain("range-1.txt");
  await expect.element(story.scope).toHaveTextContent(secondRange);
  await story.scope.click();
  await expect
    .element(story.scopeOption(secondRange))
    .toHaveAttribute("aria-selected", "true");
  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  expect(await story.scopeNames()).toEqual(["Whole story", executionScope]);
});

test("a range that shared its checkout warns in the comparison details", async () => {
  const { opened } = openWithExecution();
  await opened;
  const story = intentStoryCompare();
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain("range-1.txt");
  await story.openDetails();
  await expect.poll(story.detailsText).toContain("Published changes");
  expect(story.detailsText()).not.toContain("same checkout");

  await story.chooseScope(secondRange);
  await expect
    .poll(story.detailsText)
    .toContain("Another session was open in the same checkout");
});

test("a session known only from a launch here stays chosen, published no comparison, and is named when combined", async () => {
  const launched = makeMe.aLaunchRecord
    .refining({ identity: doneIdentity, title: "Done", source: doneSource.id })
    .reportingThrough({
      origin: "https://dashboard.example",
      reference: "0b7d3c1e-9f2a-4c5b-8d6e-1a2b3c4d5e6f",
      command: "node report.mjs",
    })
    .inClaudeSession({ sessionId: "launched-here" })
    .launchedAt(new Date(Date.now() - 7_200_000).toISOString())
    .markedDoneAt(new Date(Date.now() - 5_400_000).toISOString())
    .please();
  const launchedName = `Refinement — ${new Date(launched.launchedAt).toLocaleString()}`;
  const { opened, reads } = openWithExecution(
    makeMe.aMachineAnswer.observingDone(launched).please(),
  );
  await opened;
  const story = intentStoryCompare();
  await expect.poll(story.summaryText).toContain("Published completion");

  await story.chooseScope(launchedName);
  await story.openDetails();
  await expect
    .poll(story.detailsText)
    .toContain("This session published no comparison.");
  await expect.element(story.scope).toHaveTextContent(launchedName);
  expect(story.summaryText()).not.toContain("Published completion");
  expect(reads).toEqual([]);

  await story.chooseScope(executionScope);
  await expect
    .poll(story.detailsText)
    .toContain(unpublishedAmongExplanation(launchedName));
  expect(reads).toEqual([]);

  await story.chooseScope(launchedName);
  await expect.poll(story.treeText).toContain("range-1.txt");
  await expect.element(story.scope).toHaveTextContent(executionScope);
  expect(reads).toEqual([execution.sessionId]);
});
