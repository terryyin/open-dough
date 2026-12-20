import { expect, test } from "vitest";
import { page } from "vitest/browser";
import type {
  BacklogOrderRequest,
  BacklogOrderResult,
} from "../../src/backlogOrder.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { activate } from "./recent-stories-frame.ts";
import { boardWork } from "./board-work.ts";
import {
  a,
  b,
  c,
  work,
  other,
  refreshed,
  changedFacts,
  cancel,
  save,
  backlog,
  taken,
  reorderB,
  background,
  draftWithBFirst,
  priorities,
} from "./backlog-editing.ts";

const published = boardWork([b, c, a], {
  revision: "d".repeat(40),
  backlogText: "B\nC\nA\n",
});
const accepted = { status: "accepted", revision: published.revision } as const;
const saving = page.getByText("Edited · Saving…", { exact: true });

async function readyToSave() {
  const requests: BacklogOrderRequest[] = [];
  let answer!: (result: BacklogOrderResult) => void;
  const pending = new Promise<BacklogOrderResult>((resolve) => {
    answer = resolve;
  });
  const { supply, move } = await draftWithBFirst((request) => {
    requests.push(request);
    return pending;
  });
  move(2, 1);
  await priorities("B", "C", "A");
  await expect.element(save).toBeEnabled();
  return { requests, answer, supply };
}

test("only an explicit Save submits the draft, once even on double activation", async () => {
  const { requests, supply } = await readyToSave();
  supply([refreshed]);
  await expect.element(changedFacts).toBeVisible();
  expect(requests).toHaveLength(0);
  const button = save.element() as HTMLButtonElement;
  button.click();
  button.click();
  await expect.element(saving).toBeVisible();
  await expect.element(save).toBeDisabled();
  await expect.element(cancel).toBeDisabled();
  await expect.element(reorderB).toBeDisabled();
  expect(background(backlog)).not.toBe(background(taken));
  expect(requests).toEqual([
    {
      source: work.source.id,
      baseRevision: work.revision,
      identities: [b.identity, c.identity, a.identity],
    },
  ]);
});

test("acceptance clears the bar and tint but holds the order across a late old snapshot", async () => {
  const { answer, supply } = await readyToSave();
  await activateButton(save);
  answer(accepted);
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(cancel).not.toBeInTheDocument();
  expect(background(backlog)).toBe(background(taken));
  await priorities("B", "C", "A");
  supply([refreshed]);
  await expect.element(changedFacts).toBeVisible();
  await priorities("B", "C", "A");
  await expect.element(save).not.toBeInTheDocument();
  supply([published]);
  await expect.element(reorderB).toBeEnabled();
  await priorities("B", "C", "A");
  supply([
    boardWork([c, a, b], {
      revision: "e".repeat(40),
      backlogText: "C\nA\nB\n",
    }),
  ]);
  await priorities("C", "A", "B");
});

test("a conflict names the dispute and keeps the priorities, Save and Cancel", async () => {
  const { answer, requests } = await readyToSave();
  await activateButton(save);
  const message = "Your order and the one on origin disagree about “B”.";
  answer({ status: "conflict", message, incoming: "e".repeat(40) });
  await expect
    .element(page.getByText(`Edited · ${message}`, { exact: true }))
    .toBeVisible();
  await priorities("B", "C", "A");
  await expect.element(cancel).toBeEnabled();
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
});

test("Save failure keeps the private priorities and reports the reason", async () => {
  const { answer } = await readyToSave();
  await activateButton(save);
  answer({ status: "failed", message: "Check the configured branch." });
  await expect
    .element(page.getByText("Edited · Check the configured branch."))
    .toBeVisible();
  await priorities("B", "C", "A");
  expect(background(backlog)).not.toBe(background(taken));
  await expect.element(cancel).toBeEnabled();
});

test("a Save that settles on another project applies only to its original Board", async () => {
  const { answer, supply } = await readyToSave();
  await activateButton(save);
  await activate(page.getByRole("radio", { name: "Other" }));
  await priorities("X");
  answer(accepted);
  supply([work, other]);
  await expect.element(cancel).not.toBeInTheDocument();
  await activate(page.getByRole("radio", { name: "Open Dough" }));
  await priorities("B", "C", "A");
  await expect.element(save).not.toBeInTheDocument();
});

test("the published move arriving before Save answers keeps the pending state", async () => {
  const { answer, supply } = await readyToSave();
  await activateButton(save);
  supply([
    boardWork(published.backlog, {
      revision: published.revision,
      backlogText: published.backlogText,
      direction: "Newly published direction",
    }),
  ]);
  await activate(page.getByRole("heading", { name: "Near-future direction" }));
  await expect
    .element(page.getByText("Newly published direction"))
    .toBeVisible();
  await expect.element(saving).toBeVisible();
  await expect.element(cancel).toBeDisabled();
  answer(accepted);
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(reorderB).toBeEnabled();
  await priorities("B", "C", "A");
});
