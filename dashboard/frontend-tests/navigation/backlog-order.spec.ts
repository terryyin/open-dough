import { createElement, useLayoutEffect } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useBacklogEdit } from "../../src/BacklogEditor.tsx";
import type { PublishedWork } from "../../src/publishedWork.ts";
import {
  expectDocumentStill,
  readsWhole,
  zoomedViewport,
} from "./board-accessibility.ts";
import { ProjectActions } from "../../src/ProjectActions.tsx";
import { activateButton } from "../page-objects/activateButton.ts";
import { activate, selectCard } from "./recent-stories-frame.ts";
import { mountBoard } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import { boardWork, story } from "./board-work.ts";

const a = story("A", 1);
const b = story("B", 2);
const c = story("C", 3);
const work = boardWork([a, b, c], { backlogText: "A\nB\nC\n" });
const bUpdated = story("B", 2, {
  dependencies: {
    status: "unavailable",
    problem: "New dependency observation",
  },
});
const refreshed = boardWork([a, bUpdated, c], {
  revision: "c".repeat(40),
  backlogText: work.backlogText,
});
const changedFacts = page.getByText(
  "Dependency facts unavailable: New dependency observation",
  { exact: true },
);
const other = boardWork([story("X", 4)], { id: "other", label: "Other" });
const incoming = page.getByText("Edited · Incoming changes", { exact: true });
const cancel = page.getByRole("button", { name: "Cancel", exact: true });
const edited = page.getByText("Edited", { exact: true });
const backlog = board.column("Backlog");
const wide = { width: 1440, height: 900 };
const narrow = { width: 360, height: 740 };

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

async function editingBoard() {
  // Supply completed positions at the very same boundary as the sortable list.
  let complete: (from: number, to: number) => void;
  function Actions({ current }: { current: PublishedWork }) {
    const edit = useBacklogEdit();
    useLayoutEffect(() => {
      if (edit) complete = edit.move;
    });
    return createElement(ProjectActions, {
      source: current.source,
      work: current,
      feedbackMaintenance: undefined,
      hidden: false,
    });
  }
  const { supply } = await mountBoard(
    [work, other],
    wide,
    {},
    { beforeBoard: (current) => createElement(Actions, { current }) },
  );
  await priorities("A", "B", "C");
  return {
    supply,
    move: (from: number, to: number) => {
      complete(from, to);
    },
  };
}

async function priorities(...order: string[]) {
  await expect
    .poll(() =>
      backlog
        .getByRole("article")
        .elements()
        .map((card) => [
          card.getAttribute("aria-label"),
          card.querySelector(".story-card-priority")?.textContent,
        ]),
    )
    .toEqual(order.map((title, index) => [title, `Priority ${index + 1}`]));
}

async function draftWithBFirst() {
  const actions = await editingBoard();
  actions.move(1, 0);
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  return actions;
}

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

const background = (column: typeof backlog) =>
  getComputedStyle(column.element()).backgroundColor;
const taken = board.column("Taken");
const reorderB = backlog.getByRole("button", { name: "Reorder B" });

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

test("a priority-only change shows the warning beside direction or wrapped above stories", async () => {
  const { supply } = await draftWithBFirst();
  supply([
    boardWork([c, b, a], {
      revision: "b".repeat(40),
      backlogText: "C\nB\nA\n",
    }),
  ]);
  await expect.element(incoming).toBeVisible();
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
    expect(box(cancel).right).toBeLessThanOrEqual(size.width);
    expect(background(backlog)).not.toBe(background(taken));
  }
  await activateButton(cancel);
  await priorities("C", "B", "A");
});
