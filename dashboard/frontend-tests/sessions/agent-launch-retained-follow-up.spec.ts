import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { sessionListing } from "../../src/sessionListing.ts";
import {
  foundSession,
  heldSession,
  retainedSessionCard,
} from "./retained-session-card.ts";
import { doneCard } from "./recently-done-column-page.ts";
import { mountSessionCards, revealPage } from "./session-card-mount.ts";

function retainedCard() {
  const { owner, scope, session, observed, published, done, reading } =
    retainedSessionCard("Follow up on the retained work");
  const revision = "2".repeat(40);
  const retained = (
    title: string,
    report?: { receipt: string; message: string },
    delivered = revision,
  ) => {
    const launched = session(title).withLanding(
      makeMe.aLaunchLanding.comparing({
        base: "1".repeat(40),
        revision: delivered,
      }),
    );
    return observed(
      (report ? launched.completedWith(report) : launched).please(),
    );
  };
  return {
    owner,
    scope,
    retained,
    revision,
    mount: { published, done },
    reading: (id: string, record: ReturnType<typeof retained>) =>
      reading(id, sessionListing(record)),
  };
}

test("a direct follow-up uses its retained landing while the newer listing keeps its name", async () => {
  const { owner, scope, retained, revision, reading, mount } = retainedCard();
  const full = retained("Earlier session name");
  const { pending, answer } = heldSession(full);
  const readRetainedSession = vi.fn<MachineReadSource["readRetainedSession"]>(
    () => pending,
  );
  const machine = await mountSessionCards({
    ...mount,
    reading: reading("overview-1", full),
    machineReads: { readRetainedSession },
  });
  const card = doneCard(owner.title);
  const followUp = (title: string) =>
    card.getByRole("button", { name: `Follow up ${title}` });
  await expect.element(followUp("Earlier session name")).toBeVisible();
  expect(readRetainedSession).not.toHaveBeenCalled();

  await followUp("Earlier session name").click();
  const dialog = page.getByRole("dialog");
  await expect
    .element(dialog.getByText("Earlier session name", { exact: true }))
    .toBeVisible();
  expect(readRetainedSession.mock.calls.map(([asked]) => asked)).toEqual([
    scope,
  ]);
  await expect
    .element(
      dialog.getByText(`Landed at revision: ${revision}`, { exact: true }),
    )
    .not.toBeInTheDocument();

  const reveal = revealPage();
  machine.answerWith(reading("overview-2", retained("Current session name")));
  reveal();
  await expect
    .element(dialog.getByText("Current session name", { exact: true }))
    .toBeVisible();
  answer();
  await expect
    .element(
      dialog.getByText(`Landed at revision: ${revision}`, { exact: true }),
    )
    .toBeVisible();
  await expect
    .element(dialog.getByText("Current session name", { exact: true }))
    .toBeVisible();
  await expect
    .element(dialog.getByText("Earlier session name", { exact: true }))
    .not.toBeInTheDocument();
  expect(readRetainedSession.mock.calls.map(([asked]) => asked)).toEqual([
    scope,
  ]);
});

const first = {
  receipt: "11111111-1111-4111-8111-111111111111",
  message: "Inspect the initial report",
};
const next = {
  receipt: "22222222-2222-4222-8222-222222222222",
  message: "Read the corrected report",
};

test("reopening Follow up refreshes the landing even when the report receipt stays current", async () => {
  const { owner, retained, revision, reading, mount } = retainedCard();
  const title = "Delivered again";
  const original = retained(title, first);
  const later = "3".repeat(40);
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockResolvedValueOnce(foundSession(original))
    .mockResolvedValue(foundSession(retained(title, first, later)));
  await mountSessionCards({
    ...mount,
    reading: reading("same", original),
    machineReads: { readRetainedSession },
  });
  const open = doneCard(owner.title).getByRole("button", {
    name: `Follow up ${title}`,
  });
  const dialog = page.getByRole("dialog");
  await open.click();
  await expect
    .element(dialog.getByText(`Landed at revision: ${revision}`))
    .toBeVisible();
  await userEvent.keyboard("{Escape}");
  await open.click();
  await expect
    .element(dialog.getByText(`Landed at revision: ${later}`))
    .toBeVisible();
});

test("opening a Done message reads just that session and lets the developer retry a failed read", async () => {
  const { owner, scope, retained, reading, mount } = retainedCard();
  const full = retained("Deferred report", first);
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockResolvedValueOnce(undefined)
    .mockResolvedValue(foundSession(full));
  await mountSessionCards({
    ...mount,
    reading: reading("overview-1", full),
    machineReads: { readRetainedSession },
  });
  const card = doneCard(owner.title);
  const heading = card.getByRole("button", {
    name: "Completed with attention",
  });
  await expect.element(heading).toHaveAttribute("aria-expanded", "false");
  expect(readRetainedSession).not.toHaveBeenCalled();
  await heading.click();
  expect(readRetainedSession.mock.calls.map(([asked]) => asked)).toEqual([
    scope,
  ]);
  await card.getByRole("button", { name: "Retry report" }).click();
  await expect
    .element(card.getByRole("region", { name: "Attention message" }))
    .toHaveTextContent(first.message);
  await heading.click();
  await heading.click();
  await expect.element(card.getByText(first.message)).toBeVisible();
  expect(readRetainedSession.mock.calls.map(([asked]) => asked)).toEqual([
    scope,
    scope,
  ]);
});

test("a newer receipt replaces an inspected Done message, even if the earlier read returns late", async () => {
  const { owner, retained, reading, mount } = retainedCard();
  const old = retained("Revised instructions", first);
  const current = retained("Revised instructions", next);
  const { pending, answer } = heldSession(old);
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockReturnValueOnce(pending)
    .mockResolvedValue(foundSession(current));
  const machine = await mountSessionCards({
    ...mount,
    reading: reading("overview-1", old),
    machineReads: { readRetainedSession },
  });
  const card = doneCard(owner.title);
  await card.getByRole("button", { name: "Completed with attention" }).click();
  expect(readRetainedSession).toHaveBeenCalledTimes(1);
  const reveal = revealPage();
  machine.answerWith(reading("overview-2", current));
  reveal();
  const text = card.getByRole("region", { name: "Attention message" });
  await expect.element(text).toHaveTextContent(next.message);
  answer();
  await card.getByRole("button", { name: /^Follow up Revised/ }).click();
  const dialog = page.getByRole("dialog");
  await expect
    .element(dialog.getByText(next.message, { exact: false }))
    .toBeVisible();
  await expect
    .element(dialog.getByText(first.message, { exact: false }))
    .not.toBeInTheDocument();
  expect(readRetainedSession).toHaveBeenCalledTimes(3);
});

test("an open follow-up drops the previous message and reads the new receipt", async () => {
  const { owner, retained, reading, mount } = retainedCard();
  const old = retained("Original version", first);
  const current = retained("Updated version", next);
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockResolvedValueOnce(foundSession(old))
    .mockResolvedValue(foundSession(current));
  const machine = await mountSessionCards({
    ...mount,
    reading: reading("overview-1", old),
    machineReads: { readRetainedSession },
  });
  await doneCard(owner.title)
    .getByRole("button", { name: /^Follow up Original/ })
    .click();
  const dialog = page.getByRole("dialog");
  await expect
    .element(dialog.getByText(first.message, { exact: false }))
    .toBeVisible();
  const reveal = revealPage();
  machine.answerWith(reading("overview-2", current));
  reveal();
  await expect
    .element(dialog.getByText(next.message, { exact: false }))
    .toBeVisible();
  await expect
    .element(dialog.getByText(first.message, { exact: false }))
    .not.toBeInTheDocument();
  expect(readRetainedSession).toHaveBeenCalledTimes(2);
});
