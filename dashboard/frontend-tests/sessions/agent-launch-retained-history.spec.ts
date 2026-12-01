import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { MachineSessionsRead } from "../../src/machineSessionsRevision.ts";
import { sessionListing } from "../../src/sessionListing.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { reviewStateStore } from "../stories/recently-done-review-state-mount-page.ts";
import { doneCard } from "./recently-done-column-page.ts";
import { mountSessionCards, revealPage } from "./session-card-mount.ts";

// A retained ad hoc session of a published Done story.
function retainedSession(title: string) {
  const owner = story("Read retained history", 608);
  const completed = makeMe.aDoneRecord
    .completed({ ...owner, completedAt: minutesAgo(5) })
    .please();
  const catalog = makeMe.aDoneCatalog.holding([completed]).please();
  const session = makeMe.aLaunchRecord
    .adHoc({ instruction: title, title, storyIdentity: owner.identity })
    .inClaudeSession({ sessionId: "retained-session" })
    .launchedAt(minutesAgo(30))
    .markedDoneAt(minutesAgo(5));
  const observed = (record: ReturnType<typeof session.please>) =>
    makeMe.anObservedLaunch
      .of(record)
      .withSessionState(makeMe.aSessionState.retained("review").please())
      .please();
  return {
    scope: { host: "claude", sessionId: "retained-session" },
    owner,
    session,
    observed,
    published: boardWork([], {
      revision: catalog.done.revision,
      done: catalog.done,
    }),
    done: catalog.doneReads,
    // The overview of `listed`, naming the history revision it is part of.
    reading: (
      revision: string,
      ...listed: ReturnType<typeof observed>[]
    ): MachineSessionsRead => ({
      ...makeMe.aMachineAnswer.observing(...listed).please(),
      revision,
      historyRevision: revision,
    }),
  };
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
  const details = entry.getByRole("button", { name: "Session details" });
  await expect.element(entry).toBeVisible();
  const summary = () =>
    entry.element().querySelector(".session-entry-summary")?.textContent;
  const shown = summary();
  expect(shown).toContain("Done");
  expect(readRetainedSession).not.toHaveBeenCalled();

  await details.click();
  await expect
    .poll(() => readRetainedSession.mock.calls.map(([asked]) => asked))
    .toEqual([scope]);
  await expect.element(details).toHaveAttribute("aria-expanded", "true");
  expect(summary()).toBe(shown);

  await details.click();
  await expect.element(details).toHaveAttribute("aria-expanded", "false");
  expect(readRetainedSession).toHaveBeenCalledTimes(1);
  await details.click();
  await expect
    .poll(() => readRetainedSession.mock.calls.map(([asked]) => asked))
    .toEqual([scope, scope]);
  await expect.element(details).toHaveAttribute("aria-expanded", "true");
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
  const details = doneCard(owner.title)
    .getByRole("article", { name: `Ad hoc session for ${title}` })
    .getByRole("button", { name: "Session details" });
  details.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(details).toHaveAttribute("aria-expanded", "true");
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
  await entry.getByRole("button", { name: "Session details" }).click();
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
