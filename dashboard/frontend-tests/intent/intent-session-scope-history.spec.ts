// A Done story's published session whose launch this machine kept under
// another story: until the page has read that launch, the story offers no
// Follow up and Review scope says the session is being read; then the session
// has its retained title. A failed read keeps both as they are until the next
// check. A session opened before the story's published sessions, or its own
// launch, are read is named by Review scope as being read, then by its title.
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
import {
  doneCard,
  heldFollowUp,
} from "../sessions/recently-done-column-page.ts";
import { source } from "../sessions/recently-done-card-membership-mount-page.ts";
import {
  adHocFollowUp,
  adHocOption,
  expectIntentAt,
  mountDoneStory,
  openInIntent,
  publishedEntry,
  publishedName,
  retainedName,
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
const readingNameOf = ({ closedAt }: { readonly closedAt: string }) =>
  `Reading sessions… — ${new Date(closedAt).toLocaleString()}`;
const readingName = readingNameOf(record);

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
      return story.scopeText();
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

test("a session opened before its story's published sessions are read is named as being read, then by its title", async () => {
  const { settleListing } = await mountDoneStory({ listingHeld: true });
  await openInIntent(heldFollowUp(source.title, retainedName)).click();
  const story = intentStoryCompare();
  await expect.poll(story.scopeText).toBe("Reading sessions…");
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    "Reading sessions…",
  ]);

  settleListing();

  await expectIntentAt(retainedName);
  expect(await story.scopeNames()).not.toContain("Reading sessions…");
});

// Opens the story's own published session while this machine's launches of the
// story, the session's among them, are still held.
async function openBeforeLaunchesRead() {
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
  return { opened, settle };
}

test("a session opened before its story's sessions are read shows as being read, not as unpublished", async () => {
  const { opened, settle } = await openBeforeLaunchesRead();
  const intent = page.getByRole("main", { name: "Intent", exact: true });
  await expect
    .element(intent)
    .toHaveAttribute("data-selected-story", source.identity);
  expect(
    intent.getByText("This session published no comparison.").query(),
  ).toBeNull();
  await expect.poll(intentStoryCompare().scopeText).toBe(readingNameOf(opened));

  settle("answer");

  await expectIntentAt("Still open here", "1 changed file");
});

test("Review scope ends with a disabled reading entry until its story's launches are read", async () => {
  const { settle } = await openBeforeLaunchesRead();
  const story = intentStoryCompare();
  await expect.element(story.scope).toBeVisible();
  expect((await story.scopeNames()).at(-1)).toBe("Reading sessions…");
  await expect
    .element(story.scopeOption("Reading sessions…"))
    .toHaveAttribute("aria-disabled", "true");

  settle("answer");

  await expectIntentAt("Still open here");
  expect(await story.scopeNames()).not.toContain("Reading sessions…");
});
