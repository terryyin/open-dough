import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { sessionListing } from "../../src/sessionListing.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { doneCard } from "./recently-done-column-page.ts";
import { mountSessionCards, revealPage } from "./session-card-mount.ts";

test("a direct follow-up uses its retained landing while the newer listing keeps its name", async () => {
  const owner = story("Follow up on the retained work", 608);
  const completed = makeMe.aDoneRecord
    .completed({ ...owner, completedAt: minutesAgo(5) })
    .please();
  const catalog = makeMe.aDoneCatalog.holding([completed]).please();
  const scope = { host: "claude", sessionId: "retained-session" };
  const revision = "2".repeat(40);
  const retained = (title: string) =>
    makeMe.anObservedLaunch
      .of(
        makeMe.aLaunchRecord
          .adHoc({ instruction: title, title, storyIdentity: owner.identity })
          .inClaudeSession({ sessionId: scope.sessionId })
          .launchedAt(minutesAgo(30))
          .markedDoneAt(minutesAgo(5))
          .withLanding(
            makeMe.aLaunchLanding.comparing({ base: "1".repeat(40), revision }),
          )
          .please(),
      )
      .withSessionState(makeMe.aSessionState.unavailable().please())
      .please();
  const full = retained("Earlier session name");
  const reading = (revision: string, record: ReturnType<typeof retained>) => ({
    ...makeMe.aMachineAnswer.observing(sessionListing(record)).please(),
    revision,
    historyRevision: revision,
  });
  let answer = () => {};
  const readRetainedSession = vi.fn<MachineReadSource["readRetainedSession"]>(
    () =>
      new Promise((resolve) => {
        answer = () => {
          resolve({ kind: "found", revision: "history-1", record: full });
        };
      }),
  );
  const machine = await mountSessionCards({
    published: boardWork([], {
      revision: catalog.done.revision,
      done: catalog.done,
    }),
    done: catalog.doneReads,
    reading: reading("history-1", full),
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
  machine.answerWith(reading("history-2", retained("Current session name")));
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
