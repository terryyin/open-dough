// A Done story's published session whose launch this machine kept under
// another story: until the page has read that launch, the story offers no
// Follow up and Review scope says the session is being read; then the session
// has its retained title.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { publishedSessionRecordSchema } from "../../src/publishedSessionRecord.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import {
  selectedStoryAction,
  selectedStoryNotes,
} from "../page-objects/storyActions.ts";
import { historyAnsweringMachine } from "../sessions/history-answering-machine.ts";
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
