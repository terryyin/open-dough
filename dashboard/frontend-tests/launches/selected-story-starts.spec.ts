import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { activate, selectCard } from "../navigation/recent-stories-frame.ts";
import {
  canonicalTexts,
  consumer,
  filesAt,
  referenceWork,
  supplier,
} from "../navigation/story-reference-publication.ts";
import {
  selectedStoryActions,
  selectedStoryStart,
} from "../page-objects/storyActions.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { emulateMedia } from "../review/browser-session.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import { box } from "./launch-layout-page.ts";

const wide = { width: 1000, height: 700 };
const phone = { width: 390, height: 700 };
// Story A waits on two suppliers; Story B records no dependency and no
// readiness assessment.
const blocked = consumer;
const offered = supplier;

// The group shares the one Dashboard action row, before Start session.
async function expectInlineBeforeStartSession() {
  const startSession = page
    .getByRole("navigation", { name: "Dashboard actions", exact: true })
    .getByRole("button", { name: /^Start session in / });
  await expect.element(startSession).toBeVisible();
  const row = box(selectedStoryStart("execution"));
  const session = box(startSession);
  expect(row.top).toBeCloseTo(session.top, 0);
  expect(box(selectedStoryActions()).right).toBeLessThan(session.left);
}

async function selectOnBoard(
  selected: { title: string },
  viewport = wide,
  machine: Parameters<typeof mountBoardFrame>[3] = {},
  supplierTaken = false,
) {
  await mountBoardFrame(
    referenceWork({ supplierTaken }),
    viewport,
    "stories",
    machine,
    { detailFile: filesAt(canonicalTexts()) },
  );
  await selectCard(selected.title);
}

test("the selected Backlog story's Starts open its launch dialog from the action row", async () => {
  await selectOnBoard(offered);
  const execution = selectedStoryStart("execution");
  await expect.element(execution).toBeEnabled();
  await expect.element(selectedStoryStart("refinement")).toBeEnabled();
  await expectInlineBeforeStartSession();
  await activate(execution);
  const form = launchDialog("Start execution in Claude Code");
  await expect.element(form.dialog.getByText(offered.title)).toBeVisible();
  await expect.element(form.dialog.getByText(offered.identity)).toBeVisible();
});

test("a blocked story's row Start execution is disabled and described by its card's dependency sentence", async () => {
  await selectOnBoard(blocked);
  const execution = selectedStoryStart("execution");
  await expect.element(execution).toBeDisabled();
  await expect
    .element(execution)
    .toHaveAccessibleDescription(
      /Execution unavailable: 2 blocking dependencies\./,
    );
  await expect.element(selectedStoryStart("refinement")).toBeEnabled();
});

test("a story not assessed as ready keeps the row's Start execution offered with its note", async () => {
  await selectOnBoard(offered);
  const execution = selectedStoryStart("execution");
  await expect.element(execution).toBeEnabled();
  await expect
    .element(execution)
    .toHaveAccessibleDescription("Not assessed as ready");
  // On this wide page the note shows as the card's Start shows it today.
  const note = selectedStoryActions().getByText("Not assessed as ready", {
    exact: true,
  });
  execution.element().focus();
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Tab}");
  await expect.element(execution).toHaveFocus();
  await expect.element(note).toBeVisible();
});

test("while the selected story starts, the row's Starts are disabled and described by its card's startup status", async () => {
  await selectOnBoard(offered, wide, { accept: () => new Promise(() => {}) });
  await activate(selectedStoryStart("execution"));
  const form = launchDialog("Start execution in Claude Code");
  await expect.element(form.start).toBeEnabled();
  await activate(form.start);
  for (const workflow of ["execution", "refinement"] as const) {
    const start = selectedStoryStart(workflow);
    await expect.element(start).toBeDisabled();
    await expect
      .element(start)
      .toHaveAccessibleDescription(
        /Starting execution in Claude Code… Local startup in progress; this story's actions are unavailable until it settles\.$/,
      );
  }
});

// A Backlog card holds no Start and no launch group; what describes the row's
// Starts stays on it.
function expectCardWithoutStarts(card: ReturnType<typeof storyCard>) {
  expect(card.getByRole("button", { name: /^Start / }).elements()).toEqual([]);
  expect(
    card.getByRole("group", { name: "Launch actions" }).elements(),
  ).toEqual([]);
}

test("a blocked Backlog card keeps its dependency sentence and hands its Starts to the row", async () => {
  await selectOnBoard(blocked);
  const card = storyCard(blocked.title);
  const reason = card.getByText(/^Execution unavailable: 2 blocking/);
  await expect.element(reason).toBeVisible();
  await expect
    .element(selectedStoryStart("execution"))
    .toHaveAccessibleDescription(/Execution unavailable: 2 blocking/);
  expectCardWithoutStarts(card);
});

test("a starting Backlog card keeps its startup status and holds no Start", async () => {
  await selectOnBoard(offered, wide, { accept: () => new Promise(() => {}) });
  const card = storyCard(offered.title);
  await activate(selectedStoryStart("refinement"));
  await activate(launchDialog("Start refinement in Claude Code").start);
  await expect
    .element(card.getByText(/^Starting refinement in Claude Code…/))
    .toBeVisible();
  expectCardWithoutStarts(card);
});

test("a failed row launch's answer shows once, on the story's card", async () => {
  const explanation = "The checkout was not found. Nothing was launched.";
  await selectOnBoard(offered, wide, {
    accept: () => Promise.resolve({ kind: "failed", explanation }),
  });
  await activate(selectedStoryStart("execution"));
  await activate(launchDialog("Start execution in Claude Code").start);
  const answer = `Launch failed: ${explanation}`;
  await expect
    .element(storyCard(offered.title).getByText(answer))
    .toBeVisible();
  expect(page.getByText(answer).elements()).toHaveLength(1);
  // The row Start is described by its note and by the card's answer.
  await expect
    .element(selectedStoryStart("execution"))
    .toHaveAccessibleDescription(`Not assessed as ready ${answer}`);
});

test("a Taken selection offers no Starts in the action row", async () => {
  await selectOnBoard(blocked, wide, {}, true);
  await expect.element(selectedStoryStart("execution")).toBeVisible();
  await selectCard(supplier.title);
  await expect.element(selectedStoryActions()).toBeVisible();
  expect(
    selectedStoryActions()
      .getByRole("button", { name: /^Start / })
      .elements(),
  ).toEqual([]);
});

test("the row's Starts follow the selection to another story and leave with it", async () => {
  await selectOnBoard(blocked);
  await expect.element(selectedStoryActions()).toBeVisible();
  await selectCard(offered.title);
  await activate(selectedStoryStart("refinement"));
  const form = launchDialog("Start refinement in Claude Code");
  await expect.element(form.dialog.getByText(offered.title)).toBeVisible();
  await activate(form.cancel);
  await expect.element(form.dialog).not.toBeInTheDocument();
  await selectCard(offered.title, false);
  await expect.element(selectedStoryActions()).not.toBeInTheDocument();
});

test("at phone width each row Start is its icon with its accessible name", async () => {
  await selectOnBoard(offered, phone);
  await expectInlineBeforeStartSession();
  for (const [workflow, glyph] of [
    ["execution", "play"],
    ["refinement", "pencil"],
  ] as const) {
    const start = selectedStoryStart(workflow);
    await expect.element(start).toBeVisible();
    await expect.element(start).toHaveAccessibleName(`Start ${workflow}`);
    await expect
      .element(start.getByText(`Start ${workflow}`, { exact: true }))
      .not.toBeVisible();
    expect(start.element().querySelector("svg")?.getAttribute("class")).toMatch(
      new RegExp(glyph),
    );
  }
});

test("without hover, a phone row Start keeps its icon form and shows only its note beneath it", async () => {
  await emulateMedia([{ name: "hover", value: "none" }]);
  await selectOnBoard(offered, phone);
  const note = selectedStoryActions().getByText("Not assessed as ready", {
    exact: true,
  });
  await expect.element(note).toBeVisible();
  expect(box(note).top).toBeGreaterThanOrEqual(
    box(selectedStoryStart("execution")).bottom,
  );
  const shownNames = selectedStoryActions()
    .getByText(/^Start (execution|refinement)$/)
    .elements()
    .filter((name) => name.checkVisibility());
  expect(shownNames).toEqual([]);
});
