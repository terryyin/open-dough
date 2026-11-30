// Marking a saved held automatic start read
// (`../../server/automaticStartMessages.ts`), admitted only from this
// dashboard's own page on the launch boundary. Saving and reading the inbox:
// ./automatic-start-messages.spec.ts.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  automaticStartMessages,
  machineAutomaticStartMessagesFile,
  saveAutomaticStartMessages,
} from "../../server/automaticStartMessages.ts";
import { automaticStartMessageReadEndpoint } from "../../src/automaticStartMessage.ts";
import { host, jsonPost, launchBoundary } from "./launchRefusalBoundary.ts";

const story = { project: "doughnut", identity: "SEED-9#next", title: "Next" };
const hold = (id: string, heldAt: string) =>
  makeMe.anAutomaticStartMessage
    .holding(story)
    .identifiedAs(id)
    .heldAt(heldAt)
    .please();
const later = hold("hold-later", "2026-11-30T10:00:00.000Z");
const earlier = hold("hold-earlier", "2026-11-30T09:00:00.000Z");

// The boundary on a machine whose inbox holds both holds of the story.
async function savedHolds() {
  const boundary = launchBoundary();
  await saveAutomaticStartMessages(machineAutomaticStartMessagesFile(), [
    later,
    earlier,
  ]);
  return {
    boundary,
    marking: (id: string) =>
      boundary.send(automaticStartMessageReadEndpoint, jsonPost({ id })),
  };
}

test("concurrent marks keep one hold read, leaving the other hold of that story unread", async () => {
  const { marking } = await savedHolds();
  const answers = await Promise.all([marking(later.id), marking(later.id)]);

  const marked = {
    kind: "messages",
    messages: [{ ...later, read: true }, earlier],
  };
  expect(answers).toEqual([
    { status: 200, body: marked },
    { status: 200, body: marked },
  ]);
  expect(
    await automaticStartMessages(machineAutomaticStartMessagesFile()),
  ).toEqual(marked);
});

test("a replayed observation of a read hold keeps it read", async () => {
  const { marking } = await savedHolds();
  await marking(earlier.id);

  expect(
    await saveAutomaticStartMessages(machineAutomaticStartMessagesFile(), [
      earlier,
    ]),
  ).toEqual([]);
  expect(
    await automaticStartMessages(machineAutomaticStartMessagesFile()),
  ).toEqual({
    kind: "messages",
    messages: [later, { ...earlier, read: true }],
  });
});

test("the launch boundary refuses a read mark from another site or naming no message", async () => {
  const { boundary } = await savedHolds();
  await boundary.expectRefusal(
    automaticStartMessageReadEndpoint,
    403,
    jsonPost({ id: later.id }, { host, origin: "https://elsewhere.example" }),
  );
  await boundary.expectRefusal(
    automaticStartMessageReadEndpoint,
    400,
    jsonPost({}),
  );
  expect(
    await automaticStartMessages(machineAutomaticStartMessagesFile()),
  ).toEqual({ kind: "messages", messages: [later, earlier] });
});
