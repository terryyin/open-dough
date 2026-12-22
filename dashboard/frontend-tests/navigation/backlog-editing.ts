import type {
  BacklogOrderRequest,
  BacklogOrderResult,
} from "../../src/backlogOrder.ts";
import type { publishBacklogOrder } from "../../src/backlogOrderClient.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { renderPublishedBacklog } from "../../../Distribution/tests/support/published-backlog.mjs";
import { createElement, useLayoutEffect } from "react";
import { expect } from "vitest";
import { page } from "vitest/browser";
import { useBacklogEdit } from "../../src/BacklogEditor.tsx";
import type { PublishedWork } from "../../src/publishedWork.ts";
import { ProjectActions } from "../../src/ProjectActions.tsx";
import type { BoardLaunching } from "./board-launching.ts";
import { mountBoard } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import { boardWork, story } from "./board-work.ts";

export const a = story("A", 1);
export const b = story("B", 2);
export const c = story("C", 3);
// Not on the first Board; a later change adds it.
export const d = story("D", 4);
const listed = (entries: PublishedWork["backlog"]) =>
  entries.map(({ title, identity, canonical }) => ({
    title,
    identity,
    href: canonical.recorded,
  }));
export function queueText(...entries: PublishedWork["backlog"]) {
  return renderPublishedBacklog({ queued: listed(entries) });
}
// A later Board whose cards and file text state the same queue and Taken.
export function laterBoard(
  revision: string,
  queued: PublishedWork["backlog"],
  taken: PublishedWork["taken"] = [],
) {
  return boardWork(queued, {
    revision: revision.repeat(40),
    taken,
    backlogText: renderPublishedBacklog({
      queued: listed(queued),
      taken: listed(taken),
    }),
  });
}
export const work = boardWork([a, b, c], { backlogText: queueText(a, b, c) });
export const bUpdated = story("B", 2, {
  dependencies: {
    status: "unavailable",
    problem: "New dependency observation",
  },
});
export const refreshed = boardWork([a, bUpdated, c], {
  revision: "c".repeat(40),
  backlogText: work.backlogText,
});
export const changedFacts = page.getByText(
  "Dependency facts unavailable: New dependency observation",
  { exact: true },
);
export const other = boardWork([story("X", 4)], {
  id: "other",
  label: "Other",
});
export const incoming = page.getByText("Edited · Incoming changes", {
  exact: true,
});
export const saving = page.getByText("Edited · Saving…", { exact: true });
export const cancel = page.getByRole("button", { name: "Cancel", exact: true });
export const resolve = page.getByRole("button", {
  name: "Resolve in a session",
  exact: true,
});
export const edited = page.getByText("Edited", { exact: true });
export const backlog = board.column("Backlog");
export const wide = { width: 1440, height: 900 };
export const narrow = { width: 360, height: 740 };

export const save = page.getByRole("button", { name: "Save", exact: true });
export const background = (column: typeof backlog) =>
  getComputedStyle(column.element()).backgroundColor;
export const taken = board.column("Taken");
export const reorderB = backlog.getByRole("button", { name: "Reorder B" });

// A long answer, so the line it is read on wraps on small screens.
export const conflict = {
  status: "conflict",
  message:
    "Your order and the one on origin disagree about “Save a reorder over compatible backlog changes”, “Resolve a backlog reorder conflict in a session” and 3 more.",
  incoming: "c".repeat(40),
} as const;

export async function editingBoard({
  publish,
  readSnapshot,
  launching,
}: {
  publish?: typeof publishBacklogOrder;
  readSnapshot?: PublishedObservationReadSource["readSnapshot"];
  launching?: BoardLaunching;
} = {}) {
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
  const { supply, answerMachine } = await mountBoard(
    [work, other],
    wide,
    {},
    {
      ...(publish && { publish }),
      ...(readSnapshot && { readSnapshot }),
      launching,
      beforeBoard: (current) => createElement(Actions, { current }),
    },
  );
  await priorities("A", "B", "C");
  return {
    supply,
    answerMachine,
    move: (from: number, to: number) => {
      complete(from, to);
    },
  };
}

export async function priorities(...order: string[]) {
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

export async function draftWithBFirst(
  ...services: Parameters<typeof editingBoard>
) {
  const actions = await editingBoard(...services);
  actions.move(1, 0);
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  return actions;
}

// Records each Save and leaves it pending until the test answers the latest.
export function heldPublication() {
  const requests: BacklogOrderRequest[] = [];
  let settle!: (result: BacklogOrderResult) => void;
  return {
    requests,
    publish: (request: BacklogOrderRequest) => {
      requests.push(request);
      return new Promise<BacklogOrderResult>((resolve) => {
        settle = resolve;
      });
    },
    answer: (result: BacklogOrderResult) => {
      settle(result);
    },
  };
}
