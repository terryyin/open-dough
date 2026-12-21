// A Done story's published session whose launch this machine kept under
// another story: until the page has read that launch, the story offers no
// Follow up and Review scope says the session is being read; then the session
// has its retained title. A failed read keeps both as they are until the next
// check.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { publishedSessionRecordSchema } from "../../src/publishedSessionRecord.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import {
  selectedStoryAction,
  selectedStoryNotes,
} from "../page-objects/storyActions.ts";
import { historyAnsweringMachine } from "../sessions/history-answering-machine.ts";
import {
  pollNow,
  pollOnDemand,
} from "../sessions/recently-done-sidebar-mount-page.ts";
import { doneCard } from "../sessions/recently-done-column-page.ts";
import { source } from "../sessions/recently-done-card-membership-mount-page.ts";
import {
  adHocFollowUp,
  adHocOption,
  expectIntentAt,
  mountDoneStory,
  publishedEntry,
  publishedName,
  reviewSessionChanges,
} from "./intent-session-review-mount.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";

const title = "Launched under another story";
const record = publishedSessionRecordSchema.parse(
  makeMe.aSessionRecord
    .forStory(source.identity)
    .closedAt(minutesAgo(4))
    .please(),
);
const launch = adHocFollowUp(title, record, 18, {
  storyIdentity: "SEED-990#another",
});
const readingName = `Reading sessions… — ${new Date(record.closedAt).toLocaleString()}`;

async function mountHeld() {
  let machine: ReturnType<typeof historyAnsweringMachine> | undefined;
  await mountDoneStory({
    records: [record],
    launches: [launch],
    machineOf: (answer) => {
      machine = historyAnsweringMachine(answer);
      return machine.machine;
    },
  });
  // The story's own sessions are read before the case holds the next read.
  await expect.element(reviewSessionChanges(publishedEntry())).toBeVisible();
  await expect
    .element(doneCard(source.title).getByText("Reading sessions…"))
    .not.toBeInTheDocument();
  if (machine === undefined) throw new Error("No machine.");
  return machine.hold();
}

test("Review scope names the session by its retained title once its launch is read", async () => {
  const settle = await mountHeld();
  await reviewSessionChanges(publishedEntry()).click();
  const story = intentStoryCompare();
  await expectIntentAt(publishedName, "1 changed file");
  // The opened session leaves the choice.
  await story.chooseScope(publishedName);
  await story.chooseScope(adHocOption(readingName));
  await expectIntentAt(readingName, "1 changed file");

  settle("answer");

  await expectIntentAt(title, "1 changed file");
});

test("Follow up waits for the session's launch", async () => {
  const settle = await mountHeld();
  await boardReading.selectStory(source.title);
  await expect.element(selectedStoryNotes()).toBeVisible();
  expect(selectedStoryAction("Follow up").query()).toBeNull();

  settle("answer");

  await expect.element(selectedStoryAction("Follow up")).toBeVisible();
});

test("after a failed read, Review scope still says the session is being read, and names it at the next check", async () => {
  pollOnDemand();
  const settle = await mountHeld();
  await reviewSessionChanges(publishedEntry()).click();
  const story = intentStoryCompare();
  await expectIntentAt(publishedName, "1 changed file");
  await story.chooseScope(publishedName);
  await story.chooseScope(adHocOption(readingName));
  settle("fail");
  await expectIntentAt(readingName, "1 changed file");

  await expect
    .poll(() => {
      pollNow();
      return story.scope.element().textContent;
    })
    .toContain(title);
});

test("after a failed read, Follow up is offered at the next check", async () => {
  pollOnDemand();
  const settle = await mountHeld();
  await boardReading.selectStory(source.title);
  await expect.element(selectedStoryNotes()).toBeVisible();
  settle("fail");
  expect(selectedStoryAction("Follow up").query()).toBeNull();

  await expect
    .poll(() => {
      pollNow();
      return selectedStoryAction("Follow up").query();
    })
    .not.toBeNull();
});

test("a session opened before its story's sessions are read shows as being read, not as unpublished", async () => {
  const opened = publishedSessionRecordSchema.parse(
    makeMe.aSessionRecord
      .forStory(source.identity)
      .closedAt(minutesAgo(3))
      .please(),
  );
  const open = makeMe.aLaunchRecord
    .adHoc({
      instruction: "Still open here",
      title: "Still open here",
      storyIdentity: source.identity,
      followUp: makeMe.aFollowUp.ofStory(source, "a".repeat(40)).please(),
    })
    .reportingThrough({
      origin: "https://dashboard.example",
      reference: opened.sessionId,
      command: "node report.mjs",
    })
    .inClaudeSession({ sessionId: "still-open" })
    .launchedAt(minutesAgo(6))
    .please();
  const machine = historyAnsweringMachine(
    makeMe.aMachineAnswer.observingOpen(open).please(),
  );
  const settle = machine.hold();
  await mountDoneStory({
    records: [opened],
    machineOf: () => machine.machine,
  });
  await expect
    .element(doneCard(source.title).getByText("Reading sessions…"))
    .toBeVisible();
  expect(publishedEntry().query()).toBeNull();
  await reviewSessionChanges(doneCard(source.title)).click();
  const intent = page.getByRole("main", { name: "Intent", exact: true });
  await expect
    .element(intent)
    .toHaveAttribute("data-selected-story", source.identity);
  expect(
    intent.getByText("This session published no comparison.").query(),
  ).toBeNull();
  await expect
    .poll(() => intentStoryCompare().scope.query()?.textContent)
    .toContain("Reading sessions…");

  settle("answer");

  await expectIntentAt("Still open here", "1 changed file");
});
