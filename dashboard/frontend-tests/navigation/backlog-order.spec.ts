import { createElement, useLayoutEffect } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useBacklogEdit } from "../../src/BacklogEditor.tsx";
import { ProjectActions } from "../../src/ProjectActions.tsx";
import { activateButton } from "../page-objects/activateButton.ts";
import { mountBoard } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import { boardWork, story } from "./board-work.ts";

const work = boardWork([story("A", 1), story("B", 2), story("C", 3)]);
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
  function Actions() {
    const edit = useBacklogEdit();
    useLayoutEffect(() => {
      if (edit) complete = edit.move;
    });
    return createElement(ProjectActions, {
      source: work.source,
      work,
      feedbackMaintenance: undefined,
      hidden: false,
    });
  }
  await mountBoard([work], wide, {}, { beforeBoard: createElement(Actions) });
  await priorities("A", "B", "C");
  return (from: number, to: number) => {
    complete(from, to);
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
  const move = await editingBoard();
  move(1, 0);
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  return move;
}

test("successive completed moves renumber the draft", async () => {
  const move = await draftWithBFirst();
  move(2, 1);
  await priorities("B", "C", "A");
  await expect.element(edited).toBeVisible();
});

test("Cancel restores published priorities after multiple moves", async () => {
  const move = await draftWithBFirst();
  move(2, 1);
  await priorities("B", "C", "A");
  await activateButton(
    page.getByRole("button", { name: "Cancel", exact: true }),
  );
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});

test("a same-position drop stays clean", async () => {
  const move = await editingBoard();
  move(1, 1);
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});

test("restoring the original order by hand clears Edited", async () => {
  const move = await draftWithBFirst();
  move(0, 1);
  await priorities("A", "B", "C");
  await expect.element(edited).not.toBeInTheDocument();
});
