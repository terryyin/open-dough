// A Done story lists its published sessions once each, oldest first, after
// Whole story. A single session reads by UUID. Several sessions share one
// review naming every UUID, with the Git answers supplied by the fixture.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { inseparableExplanation } from "../../src/storyReviewContract.ts";
import {
  executionName,
  intentStoryCompare,
} from "./intent-story-compare-page.ts";
import {
  doneIdentity,
  doneSource,
  openDoneStoryComparison,
  publishedCompletion,
} from "./intent-story-compare-stories.ts";

const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 3_600_000).toISOString();
const firstRefinement = makeMe.aSessionRecord
  .forRefinementOf(doneIdentity)
  .closedAt(hoursAgo(4))
  .please();
const execution = makeMe.aSessionRecord
  .forExecutionOf(doneIdentity)
  .closedAt(hoursAgo(3))
  .please();
const secondRefinement = makeMe.aSessionRecord
  .forRefinementOf(doneIdentity)
  .closedAt(hoursAgo(2))
  .please();
const followUp = makeMe.aSessionRecord
  .forStory(doneIdentity)
  .closedAt(hoursAgo(1))
  .please();
const recorded = [followUp, secondRefinement, execution, firstRefinement];
const closed = ({ closedAt }: { readonly closedAt: string }) =>
  new Date(closedAt).toLocaleString();
const followUpName = `Title unavailable — ${closed(followUp)}`;
const executionScope = executionName(execution);
const sessionReviews = new Map(
  recorded.map((record) => [
    record.sessionId,
    makeMe.aStoryReview
      .publishedSession(
        record === followUp ? { range: { position: 1, of: 2 } } : {},
      )
      .adding(`${record.sessionId}.txt`)
      .please(),
  ]),
);
const combinedReview = makeMe.aStoryReview
  .publishedSession()
  .adding("combined.txt")
  .please();

// Opens the story; a combined request answers `combined`.
const openWithSessions = ({
  machine,
  combined = combinedReview,
}: {
  machine?: Parameters<typeof openDoneStoryComparison>[0]["machine"];
  combined?: typeof combinedReview;
} = {}) => {
  const published: string[] = [];
  const together: string[] = [];
  const opened = openDoneStoryComparison({
    publishedSessions: recorded,
    ...(machine === undefined ? {} : { machine }),
    review: (query) => {
      if (query.published !== undefined) published.push(query.published);
      if (query.together !== undefined) {
        together.push(`${query.published ?? ""},${query.together}`);
        return Promise.resolve(combined);
      }
      return Promise.resolve(
        sessionReviews.get(query.published ?? "") ?? publishedCompletion(),
      );
    },
  });
  return { opened, published, together };
};

test("a Done story lists its published sessions once each, oldest first", async () => {
  const { opened } = openWithSessions();
  await opened;

  const story = intentStoryCompare();
  await expect.element(story.scope).toHaveTextContent("Whole story");
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    `Refinement — ${closed(firstRefinement)}`,
    executionName(execution),
    `Refinement — ${closed(secondRefinement)}`,
    `Title unavailable — ${closed(followUp)}`,
  ]);
  await expect
    .element(story.scopeOption("Whole story"))
    .toHaveAttribute("aria-selected", "true");
});

test("a chosen session reviews its own changes by its UUID", async () => {
  const { opened, published } = openWithSessions();
  await opened;
  const story = intentStoryCompare();
  await expect.poll(story.summaryText).toContain("Published completion");

  await story.chooseScope(`Refinement — ${closed(secondRefinement)}`);
  await expect
    .poll(story.summaryText)
    .toContain(`Refinement — ${closed(secondRefinement)}`);
  await expect
    .poll(story.treeText)
    .toContain(`${secondRefinement.sessionId}.txt`);
  expect(story.treeText()).not.toContain(`${firstRefinement.sessionId}.txt`);
  expect(published).toEqual([secondRefinement.sessionId]);
});

test("sessions chosen together show their combined comparison until one is left", async () => {
  const { opened, together } = openWithSessions();
  await opened;
  const story = intentStoryCompare();
  const scopeName = () => story.scope.element().textContent.trim();
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain(`${execution.sessionId}.txt`);
  await story.chooseScope(`Ad hoc ${followUpName}`);
  await expect.poll(scopeName).toBe("Multiple selected");
  await expect.poll(story.treeText).toContain("combined.txt");
  expect(together).toEqual([`${execution.sessionId},${followUp.sessionId}`]);
  await story.refresh();
  await expect.poll(() => together.length).toBe(2);
  await expect.poll(story.treeText).toContain("combined.txt");
  await expect.poll(scopeName).toBe("Multiple selected");
  expect(await story.scopeNames()).not.toContain("Published range 1 of 2");
  const selected = story.scopeList.getByRole("option", { selected: true });
  expect(
    selected.elements().map((option) => option.textContent.trim()),
  ).toEqual([executionScope, followUpName]);
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain(`${followUp.sessionId}.txt`);
  expect(await story.scopeNames()).toContain("Published range 1 of 2");
  await expect.poll(scopeName).toBe(followUpName);
  await story.chooseScope(executionScope);
  await expect.poll(story.treeText).toContain("combined.txt");
  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.treeText).toContain("a.spec.ts");
});

// Chooses execution and follow-up together; the follow-up needs left-out work.
const chooseInseparableSessions = async () => {
  const combined = makeMe.aStoryReview
    .inseparableSessions(followUp.sessionId, [
      execution.sessionId,
      followUp.sessionId,
    ])
    .please();
  await openWithSessions({ combined }).opened;
  const story = intentStoryCompare();
  await story.chooseScope(executionScope);
  await story.chooseScope(`Ad hoc ${followUpName}`);
  return story;
};

test("sessions that cannot be combined name the one needing left-out work as the scope names it", async () => {
  const story = await chooseInseparableSessions();

  await story.openDetails();
  await expect
    .poll(story.detailsText)
    .toContain(inseparableExplanation(followUpName));
  expect(story.detailsText()).not.toContain(followUp.sessionId);
});

test.each([
  { session: "the follow-up", name: followUpName, record: followUp },
  { session: "the execution", name: executionScope, record: execution },
])(
  "sessions that cannot be combined offer $session on its own",
  async ({ name, record }) => {
    const story = await chooseInseparableSessions();

    await story.chooseOnItsOwn(name);
    await expect.element(story.scope).toHaveTextContent(name);
    await expect.poll(story.treeText).toContain(`${record.sessionId}.txt`);
  },
);

test("Whole story returns from a session to the story comparison", async () => {
  const { opened } = openWithSessions();
  await opened;
  const story = intentStoryCompare();
  const chosen = `Refinement — ${closed(secondRefinement)}`;
  await story.chooseScope(chosen);
  await expect
    .poll(story.treeText)
    .toContain(`${secondRefinement.sessionId}.txt`);

  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.summaryText).toContain("Published completion");
  await expect.poll(story.treeText).toContain("a.spec.ts");
  expect(story.treeText()).not.toContain(`${secondRefinement.sessionId}.txt`);
});

test("a session also known from a launch here is listed once", async () => {
  const kept = makeMe.aLaunchRecord
    .adHoc({
      instruction: "Follow up here",
      title: "Follow up here",
      storyIdentity: doneIdentity,
      source: doneSource.id,
      followUp: makeMe.aFollowUp
        .ofStory({ identity: doneIdentity }, "a".repeat(40))
        .please(),
    })
    .reportingThrough({
      origin: "https://dashboard.example",
      reference: followUp.sessionId,
      command: "node report.mjs",
    })
    .inClaudeSession({ sessionId: "follow-up-here" })
    .launchedAt(hoursAgo(1.5))
    .markedDoneAt(hoursAgo(1))
    .please();
  const { opened } = openWithSessions({
    machine: makeMe.aMachineAnswer.observingDone(kept).please(),
  });
  await opened;

  const names = await intentStoryCompare().scopeNames();
  expect(names).toContain("Follow up here");
  expect(names.filter((name) => name.startsWith("Title unavailable"))).toEqual(
    [],
  );
});

test("a newly selected story starts at Whole story", async () => {
  const { opened } = openWithSessions();
  const mounted = await opened;
  const story = intentStoryCompare();
  await story.chooseScope(executionName(execution));
  await expect.element(story.scope).toHaveTextContent(executionName(execution));

  await mounted.selectStory(undefined);
  await mounted.selectStory(doneIdentity);
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.summaryText).toContain("Published completion");
});
