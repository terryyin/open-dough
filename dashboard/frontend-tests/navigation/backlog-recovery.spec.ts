import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { PublishedSnapshot } from "../../src/authenticatedRead.ts";
import type { publishBacklogOrder } from "../../src/backlogOrderClient.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { expectDocumentStill, zoomedViewport } from "./board-accessibility.ts";
import {
  a,
  b,
  c,
  d,
  work,
  queueText,
  laterBoard,
  save,
  cancel,
  reorderB,
  backlog,
  background,
  taken,
  draftWithBFirst,
  priorities,
} from "./backlog-editing.ts";

const intended = { revision: "b".repeat(40), backlog: queueText(b, a, c) };
const unchanged = { revision: "d".repeat(40), backlog: work.backlogText };
const check = page.getByRole("button", { name: "Check origin" });
const checking = page.getByText("Edited · Checking origin…");
const uncertain = {
  status: "uncertain",
  message: "Push unconfirmed.",
} as const;
const failed = { status: "failed", message: "Check the branch." } as const;
const accepted = { status: "accepted", revision: intended.revision } as const;

function services() {
  return {
    publish: vi.fn<typeof publishBacklogOrder>().mockResolvedValue(uncertain),
    read: vi.fn<PublishedObservationReadSource["readSnapshot"]>(),
  };
}

test("after a definite failure Save retries the original intent without an origin check", async () => {
  const { publish, read } = services();
  publish.mockResolvedValueOnce(failed).mockResolvedValueOnce(accepted);
  await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect
    .element(page.getByText("Edited · Check the branch."))
    .toBeVisible();
  await expect.element(save).toBeEnabled();
  expect(publish).toHaveBeenCalledTimes(1);
  await activateButton(save);
  await expect.element(cancel).not.toBeInTheDocument();
  expect(publish).toHaveBeenCalledTimes(2);
  expect(publish.mock.calls[1]).toEqual(publish.mock.calls[0]);
  expect(read).not.toHaveBeenCalled();
});

test("Cancel after a failed Save restores the Board without retrying", async () => {
  const { publish } = services();
  publish.mockResolvedValue(failed);
  await draftWithBFirst({ publish });
  await activateButton(save);
  await expect
    .element(page.getByText("Edited · Check the branch."))
    .toBeVisible();
  await activateButton(cancel);
  await priorities("A", "B", "C");
  expect(publish).toHaveBeenCalledTimes(1);
});

test("a lost response checks fresh origin and holds the published order over the old Board", async () => {
  const { publish, read } = services();
  publish.mockRejectedValueOnce(new TypeError("Network disconnected"));
  read.mockResolvedValue(intended);
  await draftWithBFirst({ publish, readSnapshot: read });
  expect(read).not.toHaveBeenCalled();
  await activateButton(save);
  await expect.element(save).not.toBeInTheDocument();
  expect(read).toHaveBeenCalledExactlyOnceWith(
    work.source,
    expect.any(AbortSignal),
    undefined,
    true,
  );
  expect(background(backlog)).toBe(background(taken));
  await priorities("B", "A", "C");
  expect(publish).toHaveBeenCalledTimes(1);
});

test("an observation of our own push during confirmation never becomes a conflict", async () => {
  const { publish, read } = services();
  let answer!: (snapshot: PublishedSnapshot) => void;
  read.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const { supply } = await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect.element(checking).toBeVisible();
  supply([laterBoard("b", [b, a, c])]);
  await expect.element(taken.getByRole("article")).not.toBeInTheDocument();
  await expect.element(checking).toBeVisible();
  await expect.element(save).toBeDisabled();
  await expect.element(reorderB).toBeDisabled();
  answer(intended);
  await expect.element(cancel).not.toBeInTheDocument();
  await expect.element(reorderB).toBeEnabled();
  await priorities("B", "A", "C");
  expect(publish).toHaveBeenCalledTimes(1);
});

test.each([
  {
    change: "D added and C taken",
    text: laterBoard("d", [b, a, d], [c]).backlogText,
  },
  { change: "a file-only change", text: `${intended.backlog}\n` },
])(
  "origin holding the draft's moves with $change confirms the Save",
  async ({ text }) => {
    const { publish, read } = services();
    read.mockResolvedValue({ ...intended, backlog: text });
    await draftWithBFirst({ publish, readSnapshot: read });
    await activateButton(save);
    await expect.element(cancel).not.toBeInTheDocument();
    await priorities("B", "A", "C");
    expect(publish).toHaveBeenCalledTimes(1);
  },
);

test.each([
  { held: "the original backlog", text: unchanged.backlog },
  {
    held: "only a compatible change",
    text: laterBoard("d", [a, b, d], [c]).backlogText,
  },
])(
  "fresh origin holding $held permits only an explicit retry",
  async ({ text }) => {
    const { publish, read } = services();
    publish.mockResolvedValueOnce(uncertain).mockResolvedValueOnce(accepted);
    read.mockResolvedValue({ ...unchanged, backlog: text });
    await draftWithBFirst({ publish, readSnapshot: read });
    await activateButton(save);
    await expect.element(page.getByText(/Save to retry/)).toBeVisible();
    await expect.element(save).toBeEnabled();
    expect(publish).toHaveBeenCalledTimes(1);
    await activateButton(save);
    await expect.element(save).not.toBeInTheDocument();
    expect(publish).toHaveBeenCalledTimes(2);
    expect(publish.mock.calls[1]).toEqual(publish.mock.calls[0]);
  },
);

test("fresh origin with C above B shows the conflict and keeps Save and Cancel", async () => {
  const { publish, read } = services();
  read.mockResolvedValue({ ...unchanged, backlog: queueText(a, c, b) });
  await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect
    .element(page.getByText(/disagree about “A”, “B” and 1 more/))
    .toBeVisible();
  await priorities("B", "A", "C");
  await expect.element(save).toBeEnabled();
  await expect.element(cancel).toBeEnabled();
  expect(publish).toHaveBeenCalledTimes(1);
});

test("a failed check keeps the private order and checks again without resending", async () => {
  const { publish, read } = services();
  read
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce(intended);
  await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect.element(page.getByText(/Save unconfirmed/)).toBeVisible();
  await expect.element(save).toBeDisabled();
  await expect.element(cancel).toBeEnabled();
  await expect.element(reorderB).toBeDisabled();
  await priorities("B", "A", "C");
  expect(background(backlog)).not.toBe(background(taken));
  await page.viewport(zoomedViewport.width, zoomedViewport.height);
  await expect.element(check).toBeVisible();
  expectDocumentStill();
  await activateButton(check);
  await expect.element(cancel).not.toBeInTheDocument();
  expect(read).toHaveBeenCalledTimes(2);
  expect(publish).toHaveBeenCalledTimes(1);
});

test("an unconfirmed Save over a changed Board offers only Check origin and Cancel until confirmed", async () => {
  const { publish, read } = services();
  read
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce(intended);
  const { supply } = await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect.element(check).toBeVisible();
  supply([laterBoard("b", [b, a, c])]);
  await expect.element(taken.getByRole("article")).not.toBeInTheDocument();
  await expect.element(check).toBeEnabled();
  await expect.element(cancel).toBeEnabled();
  await expect.element(save).toBeDisabled();
  await expect.element(reorderB).toBeDisabled();
  await activateButton(check);
  await expect.element(cancel).not.toBeInTheDocument();
  await expect.element(reorderB).toBeEnabled();
  expect(publish).toHaveBeenCalledTimes(1);
});

test("an unrecorded check cannot authorize a retry from the former confirmation", async () => {
  const { publish, read } = services();
  read.mockResolvedValue({ ...unchanged, unrecorded: true });
  await draftWithBFirst({ publish, readSnapshot: read });
  await activateButton(save);
  await expect.element(check).toBeEnabled();
  await expect.element(save).toBeDisabled();
  await activateButton(cancel);
  await priorities("A", "B", "C");
  expect(publish).toHaveBeenCalledTimes(1);
});
