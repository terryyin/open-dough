import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { sessionListing } from "../../src/sessionListing.ts";
import { retainedSessionCard } from "./retained-session-card.ts";
import { reviewStateStore } from "../stories/recently-done-review-state-mount-page.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";
import { doneCard } from "./recently-done-column-page.ts";
import { mountSessionCards, revealPage } from "./session-card-mount.ts";

function retainedSession(title: string) {
  const card = retainedSessionCard("Read retained history");
  return { ...card, session: card.session(title) };
}

test("a failed history read leaves retained sessions as shown and the next opening asks for the same session again", async () => {
  const title = "Retained through a failure";
  const { owner, session, observed, published, done, reading, scope } =
    retainedSession(title);
  const record = observed(session.please());
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockResolvedValueOnce(undefined)
    .mockResolvedValue({
      kind: "found",
      revision: "history-1",
      record,
    });
  await mountSessionCards({
    published,
    done,
    reading: reading("history-1", record),
    machineReads: { readRetainedSession },
  });
  const entry = doneCard(owner.title).getByRole("article", {
    name: `Ad hoc session for ${title}`,
  });
  const followUp = entry.getByRole("button", { name: /^Follow up/ });
  await expect.element(entry).toBeVisible();
  const summary = () =>
    entry.element().querySelector(".session-entry-summary")?.textContent;
  const shown = summary();
  expect(shown).toContain("Done");
  expect(readRetainedSession).not.toHaveBeenCalled();

  await followUp.click();
  await expect
    .poll(() => readRetainedSession.mock.calls.map(([asked]) => asked))
    .toEqual([scope]);
  expect(summary()).toBe(shown);

  await userEvent.keyboard("{Escape}");
  expect(readRetainedSession).toHaveBeenCalledTimes(1);
  await followUp.click();
  await expect
    .poll(() => readRetainedSession.mock.calls.map(([asked]) => asked))
    .toEqual([scope, scope]);
  expect(summary()).toBe(shown);
});

test("a history answer adding a retained session's detail keeps its Needs review cue shown", async () => {
  const title = "Retained with its reporting";
  const { owner, session, observed, published, done, reading, scope } =
    retainedSession(title);
  const full = observed(
    session
      .reportingThrough({
        origin: "https://dashboard.example",
        reference: "retained-reporting",
        command: "node report.mjs",
      })
      .please(),
  );
  let answerHistory = () => {};
  const readRetainedSession = vi.fn<MachineReadSource["readRetainedSession"]>(
    () =>
      new Promise((resolve) => {
        answerHistory = () => {
          resolve({ kind: "found", revision: "history-1", record: full });
        };
      }),
  );
  await mountSessionCards({
    published,
    done,
    reading: reading("history-1", sessionListing(full)),
    machineReads: { readRetainedSession },
    reviewStates: reviewStateStore().read,
  });
  await page.getByRole("button", { name: /^Sessions/ }).click();
  const region = page.getByRole("region", { name: "Recently done sessions" });
  const header = region.getByRole("button", { name: "Recently done sessions" });
  if (header.element().getAttribute("aria-expanded") !== "true")
    await header.click();
  const cue = region.getByText("Needs review", { exact: true });
  await expect.element(cue).toBeVisible();
  expect(readRetainedSession).not.toHaveBeenCalled();
  const followUp = doneCard(owner.title)
    .getByRole("article", { name: `Ad hoc session for ${title}` })
    .getByRole("button", { name: /^Follow up/ });
  followUp.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => readRetainedSession.mock.calls.map(([asked]) => asked))
    .toEqual([scope]);
  let dropped = false;
  const watching = new MutationObserver(() => {
    if (cue.query() === null) dropped = true;
  });
  watching.observe(region.element(), { subtree: true, childList: true });
  onTestFinished(() => {
    watching.disconnect();
  });
  answerHistory();
  // Gives the answer its renders and the links their next read.
  for (let frame = 0; frame < 3; frame += 1)
    await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(dropped).toBe(false);
  await expect.element(cue).toBeVisible();
});

test("a held detail read cannot restore a removed retained listing", async () => {
  const title = "Removed during inspection";
  const { owner, session, observed, published, done, reading } =
    retainedSession(title);
  const record = observed(session.please());
  let answer = () => {};
  const readRetainedSession = vi.fn<MachineReadSource["readRetainedSession"]>(
    () =>
      new Promise((resolve) => {
        answer = () => {
          resolve({ kind: "found", revision: "history-1", record });
        };
      }),
  );
  const machine = await mountSessionCards({
    published,
    done,
    reading: reading("history-1", sessionListing(record)),
    machineReads: { readRetainedSession },
  });
  const entry = doneCard(owner.title).getByRole("article", {
    name: `Ad hoc session for ${title}`,
  });
  await entry.getByRole("button", { name: /^Follow up/ }).click();
  const signal = readRetainedSession.mock.lastCall?.[1];
  expect(signal?.aborted).toBe(false);

  const reveal = revealPage();
  machine.answerWith(reading("history-2"));
  reveal();
  await expect.element(entry).not.toBeInTheDocument();
  await expect.poll(() => signal?.aborted).toBe(true);
  answer();
  await expect.element(entry).not.toBeInTheDocument();
});

test("a story follow-up reads the selected session details only on disclosure and refuses a mismatched receipt", async () => {
  const title = "Retained for the composer";
  const { owner, session, observed, published, done, reading, scope } =
    retainedSession(title);
  const old = observed(
    session
      .completedWith({
        message: "Obsolete message",
        receipt: "11111111-1111-4111-8111-111111111111",
      })
      .please(),
  );
  const current = observed(
    session
      .completedWith({
        message: "Latest message",
        receipt: "22222222-2222-4222-8222-222222222222",
      })
      .please(),
  );
  const readRetainedSession = vi
    .fn<MachineReadSource["readRetainedSession"]>()
    .mockResolvedValueOnce({
      kind: "found",
      revision: "history-1",
      record: old,
    })
    .mockResolvedValue({
      kind: "found",
      revision: "history-2",
      record: current,
    });
  await mountSessionCards({
    published,
    done,
    reading: reading("history-2", sessionListing(current)),
    machineReads: { readRetainedSession },
  });
  await doneCard(owner.title)
    .getByRole("heading", { name: owner.title, exact: true })
    .first()
    .click();
  await selectedStoryAction("Follow up").click();
  const chooser = page.getByRole("group", { name: "Attach sessions" });
  await expect.element(chooser).toBeVisible();
  expect(readRetainedSession).not.toHaveBeenCalled();
  await chooser.getByText(/^Details for Retained for the composer/).click();
  const retry = chooser.getByRole("button", { name: "Retry report" });
  await expect.element(retry).toBeVisible();
  await expect.element(chooser).not.toHaveTextContent("Obsolete message");
  await retry.click();
  await expect.element(chooser.getByText("Latest message")).toBeVisible();
  expect(readRetainedSession.mock.calls.map(([asked]) => asked)).toEqual([
    scope,
    scope,
  ]);
});
