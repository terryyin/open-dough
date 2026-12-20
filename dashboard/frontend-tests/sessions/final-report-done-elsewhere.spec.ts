// A final report left open while its session is marked Done elsewhere: the
// page keeps reading that session, whose story no card shows, and the report
// no longer offers to mark it done.
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { authenticatedSessionServices } from "../../src/sessionServices.ts";
import { mark, panel } from "./final-report-page.ts";
import { historyAnsweringMachine } from "./history-answering-machine.ts";
import { mountSessions, pollNow } from "./recently-done-sidebar-mount-page.ts";

const title = "Story no card shows";
const reported = () =>
  makeMe.aLaunchRecord
    .executing({ identity: "SEED-611#unlisted", title })
    .inClaudeSession({ sessionId: "reported" })
    .completedWith({ message: "Finished." });
const answering = (record: LaunchRecord) =>
  makeMe.aMachineAnswer
    .observing(
      makeMe.anObservedLaunch
        .of(record)
        .withSessionState(makeMe.aSessionState.retained("review").please())
        .withWorkspace("missing")
        .please(),
    )
    .please();

test("a report left open no longer offers Mark as done once its session is marked elsewhere", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const machine = historyAnsweringMachine(answering(reported().please()));
  const shown = await mountSessions(machine.machine, {
    sessions: {
      ...authenticatedSessionServices,
      readFinalReport: () =>
        Promise.resolve({
          kind: "available",
          turnId: "reported-turn",
          text: "Finished.",
        }),
    },
  });
  await shown.sidebar.getByRole("button", { name: title }).first().click();
  await expect.element(mark).toBeVisible();

  machine.answer(answering(reported().markedDone().please()));

  await expect
    .poll(() => {
      pollNow();
      return mark.query();
    })
    .toBeNull();
  await expect.element(panel).toBeVisible();
});
