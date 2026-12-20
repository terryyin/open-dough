import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { activateButton } from "../page-objects/activateButton.ts";
import {
  expectDocumentStill,
  readsWhole,
  zoomedViewport,
} from "./board-accessibility.ts";
import { story } from "./board-work.ts";
import {
  a,
  b,
  bUpdated,
  c,
  work,
  narrow,
  changedFacts,
  incoming,
  saving,
  cancel,
  save,
  backlog,
  taken,
  reorderB,
  background,
  draftWithBFirst,
  heldPublication,
  laterBoard,
  priorities,
} from "./backlog-editing.ts";

const d = story("D", 4);
const e = story("E", 5);
const dAddedCTaken = laterBoard("c", [a, b, d], [c]);
const accepted = { status: "accepted", revision: "d".repeat(40) } as const;
const conflict = {
  status: "conflict",
  message:
    "Your order and the one on origin disagree about “Save a reorder over compatible backlog changes”, “Resolve a backlog reorder conflict in a session” and 3 more.",
  incoming: "c".repeat(40),
} as const;
const incomingConflict = page.getByText(
  `Edited · Incoming changes · ${conflict.message}`,
  { exact: true },
);

async function draftOver(board: ReturnType<typeof laterBoard>) {
  const { requests, publish, answer } = heldPublication();
  const { supply } = await draftWithBFirst(publish);
  supply([board]);
  await expect.element(incoming).toBeVisible();
  return { requests, answer, supply };
}

test("Save over an incoming change sends the original intent and holds the order until the Board shows it", async () => {
  const { requests, answer, supply } = await draftOver(dAddedCTaken);
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  expect(requests).toEqual([
    {
      source: work.source.id,
      baseRevision: work.revision,
      identities: [b.identity, a.identity, c.identity],
    },
  ]);
  answer(accepted);
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(reorderB).toBeDisabled();
  await priorities("B", "A", "D");
  supply([laterBoard("d", [b, a, d], [c])]);
  await expect.element(reorderB).toBeEnabled();
  await priorities("B", "A", "D");
});

test("a reconciled Board arriving before the answer is released on acceptance", async () => {
  const { answer, supply } = await draftOver(dAddedCTaken);
  await activateButton(save);
  supply([laterBoard("d", [bUpdated, a, d], [c])]);
  await expect.element(changedFacts).toBeVisible();
  await expect.element(saving).toBeVisible();
  await expect.element(cancel).toBeDisabled();
  answer(accepted);
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(reorderB).toBeEnabled();
  await priorities("B", "A", "D");
});

test("acceptance of moves the Board already showed ends the hold without another change", async () => {
  const { answer } = await draftOver(laterBoard("d", [b, a, d, c]));
  await priorities("B", "A", "C", "D");
  await activateButton(save);
  answer(accepted);
  await priorities("B", "A", "D", "C");
  await expect.element(reorderB).toBeEnabled();
});

test("after a conflict a further change keeps the draft and Save sends the same intent", async () => {
  const { requests, answer, supply } = await draftOver(
    laterBoard("c", [c, b, a]),
  );
  await activateButton(save);
  answer(conflict);
  await expect.element(incomingConflict).toBeVisible();
  supply([laterBoard("e", [a, b, c, e])]);
  await priorities("B", "A", "C", "E");
  await expect.element(incomingConflict).toBeVisible();
  await expect.element(reorderB).toBeDisabled();
  await expect.element(cancel).toBeEnabled();
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
});

const box = (part: typeof backlog) => part.element().getBoundingClientRect();
const heading = page.getByRole("heading", { name: "Near-future direction" });

async function expectWrappedAboveStories(status: typeof incoming) {
  for (const size of [narrow, zoomedViewport]) {
    await page.viewport(size.width, size.height);
    expectDocumentStill();
    expect(box(status).top).toBeGreaterThanOrEqual(box(heading).bottom);
    expect(box(cancel).bottom).toBeLessThanOrEqual(box(backlog).top);
    expect(readsWhole(status.element())).toBe(true);
    expect(box(status).left).toBeGreaterThanOrEqual(0);
    expect(box(status).right).toBeLessThanOrEqual(size.width);
    expect(box(save).left).toBeGreaterThanOrEqual(0);
    expect(box(cancel).right).toBeLessThanOrEqual(size.width);
    expect(background(backlog)).not.toBe(background(taken));
  }
}

test("a priority-only change shows the warning beside direction or wrapped above stories", async () => {
  await draftOver(laterBoard("c", [c, b, a]));
  expect(box(incoming).left).toBeGreaterThan(box(heading).right);
  expect(box(incoming).top).toBeLessThan(box(heading).bottom);
  await expectWrappedAboveStories(incoming);
  await activateButton(cancel);
  await priorities("C", "B", "A");
});

test("a conflict message beside the warning reads whole above stories on small screens", async () => {
  const { answer } = await draftOver(laterBoard("c", [c, b, a]));
  await activateButton(save);
  answer(conflict);
  await expect.element(incomingConflict).toBeVisible();
  await expectWrappedAboveStories(incomingConflict);
  await activateButton(cancel);
  await priorities("C", "B", "A");
});
