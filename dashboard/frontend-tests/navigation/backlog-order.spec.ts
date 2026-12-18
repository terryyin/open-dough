import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  expectDocumentStill,
  readsWhole,
  zoomedViewport,
} from "./board-accessibility.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { activate, selectCard } from "./recent-stories-frame.ts";
import { mountBoard } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import { boardWork, story } from "./board-work.ts";
import {
  a,
  b,
  c,
  work,
  other,
  refreshed,
  changedFacts,
  wide,
  narrow,
  incoming,
  cancel,
  save,
  edited,
  backlog,
  taken,
  reorderB,
  background,
  editingBoard,
  draftWithBFirst,
  priorities,
} from "./backlog-editing.ts";

test("each queued story reserves a touch handle beside its content at phone and desktop widths", async () => {
  await mountBoard([work], narrow);
  const handles = page.getByRole("button", { name: /^Reorder / });
  await expect.element(handles.first()).toBeVisible();
  for (const size of [narrow, wide]) {
    if (size === wide) await page.viewport(size.width, size.height);
    expect(handles.elements()).toHaveLength(work.backlog.length);
    for (const { title } of work.backlog) {
      const card = backlog.getByRole("article", { name: title, exact: true });
      const handle = card.getByRole("button", { name: `Reorder ${title}` });
      const hit = handle.element().getBoundingClientRect();
      expect(hit.width).toBeGreaterThanOrEqual(44);
      expect(hit.height).toBeGreaterThanOrEqual(44);
      expect(hit.left).toBe(card.element().getBoundingClientRect().left);
      expect(hit.right).toBeLessThanOrEqual(
        card.getByRole("heading").element().getBoundingClientRect().left,
      );
      expect(getComputedStyle(handle.element()).touchAction).toBe("none");
      expect(
        parseFloat(getComputedStyle(card.element()).borderLeftWidth),
      ).toBeGreaterThan(4);
    }
  }
});

test("successive completed moves renumber the draft", async () => {
  const { move } = await draftWithBFirst();
  move(2, 1);
  await priorities("B", "C", "A");
  await expect.element(edited).toBeVisible();
});

test("Cancel restores published priorities after multiple moves", async () => {
  const { move } = await draftWithBFirst();
  move(2, 1);
  await priorities("B", "C", "A");
  await activateButton(cancel);
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});

test("a same-position drop stays clean", async () => {
  const { move } = await editingBoard();
  move(1, 1);
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});

test("restoring the original order by hand clears Edited", async () => {
  const { move } = await draftWithBFirst();
  move(0, 1);
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});

test("the tinted draft stays with its project through selection and an unrelated revision", async () => {
  const { supply, move } = await draftWithBFirst();
  const tint = background(backlog);
  expect(tint).not.toBe(background(taken));
  await selectCard("B");
  await board.expectStoryHighlight(
    backlog.getByRole("article", { name: "B", exact: true }),
  );
  expect(background(backlog)).toBe(tint);
  supply([refreshed, other]);
  await expect.element(changedFacts).toBeVisible();
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  expect(background(backlog)).toBe(tint);
  await activate(page.getByRole("radio", { name: "Other" }));
  await priorities("X");
  await expect.element(edited).not.toBeInTheDocument();
  expect(background(backlog)).toBe(background(taken));
  await activate(page.getByRole("radio", { name: "Open Dough" }));
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  expect(background(backlog)).toBe(tint);
  move(2, 1);
  await priorities("B", "C", "A");
});

test("incoming membership leaves C only in Taken and disables sorting until Cancel", async () => {
  const { supply, move } = await draftWithBFirst();
  const tint = background(backlog);
  supply([
    boardWork([a, story("D", 4), b], {
      revision: "b".repeat(40),
      backlogText: "A\nD\nB\nTaken: C\n",
      taken: [c],
    }),
  ]);
  await expect.element(incoming).toBeVisible();
  expect(background(backlog)).toBe(tint);
  await priorities("B", "A", "D");
  await expect
    .element(taken.getByRole("article", { name: "C", exact: true }))
    .toBeVisible();
  await expect.element(reorderB).toBeDisabled();
  move(2, 0);
  await selectCard("B");
  await priorities("B", "A", "D");
  await activateButton(cancel);
  await priorities("A", "D", "B");
  await expect.element(incoming).not.toBeInTheDocument();
  await expect.element(reorderB).toBeEnabled();
  expect(background(backlog)).toBe(background(taken));
});

test("a file-only change locks the draft even after the original bytes return", async () => {
  const { supply } = await draftWithBFirst();
  supply([
    boardWork([a, b, c], {
      revision: "b".repeat(40),
      backlogText: `${work.backlogText}\n`,
    }),
  ]);
  await expect.element(incoming).toBeVisible();
  supply([refreshed]);
  await expect.element(changedFacts).toBeVisible();
  await expect.element(incoming).toBeVisible();
  await expect.element(reorderB).toBeDisabled();
});

async function incomingPriorityChange() {
  const { supply } = await draftWithBFirst();
  supply([
    boardWork([c, b, a], {
      revision: "b".repeat(40),
      backlogText: "C\nB\nA\n",
    }),
  ]);
  await expect.element(incoming).toBeVisible();
}

test("an incoming priority change disables Save before submission", async () => {
  await incomingPriorityChange();
  await expect.element(save).toBeDisabled();
});

test("a priority-only change shows the warning beside direction or wrapped above stories", async () => {
  await incomingPriorityChange();
  const heading = page.getByRole("heading", { name: "Near-future direction" });
  const box = (part: typeof backlog) => part.element().getBoundingClientRect();
  expect(box(incoming).left).toBeGreaterThan(box(heading).right);
  expect(box(incoming).top).toBeLessThan(box(heading).bottom);
  for (const size of [narrow, zoomedViewport]) {
    await page.viewport(size.width, size.height);
    expectDocumentStill();
    expect(box(incoming).top).toBeGreaterThanOrEqual(box(heading).bottom);
    expect(box(cancel).bottom).toBeLessThanOrEqual(box(backlog).top);
    expect(readsWhole(incoming.element())).toBe(true);
    expect(box(save).left).toBeGreaterThanOrEqual(0);
    expect(box(cancel).right).toBeLessThanOrEqual(size.width);
    expect(background(backlog)).not.toBe(background(taken));
  }
  await activateButton(cancel);
  await priorities("C", "B", "A");
});
