// A launch this page follows states the Done history it needs
// (../../src/askedLaunches.ts), since its session can be marked Done
// elsewhere before this page lists it.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { referenceHistoryKey } from "../../src/sessionHistory.ts";
import { sessionHistoryNeeds } from "../../src/sessionHistoryNeeds.ts";
import { project, startFollowedLaunch } from "./followed-launch-page.ts";

test("a followed launch needs the session reporting for it, so one already marked Done is still presented", async () => {
  const reporting = () =>
    makeMe.anAcceptedAttempt.adHoc().capturingLanding({
      reporting: {
        origin: "https://dashboard.example",
        command: "node report.mjs",
      },
    });
  const asked = makeMe.anAttemptObservation
    .of(reporting().please())
    .owned(true)
    .running(true)
    .please();
  const needs = sessionHistoryNeeds();
  const needed = () => [...needs.collected().keys];
  const shown = await startFollowedLaunch(
    asked,
    () => Promise.resolve(undefined),
    makeMe.aMachineAnswer.please(),
    needs,
  );
  expect(needed()).toEqual([referenceHistoryKey(project.id, asked.id)]);

  const marked = makeMe.aLaunchRecord
    .adHoc({ title: "Done before it was listed" })
    .inClaudeSession({ sessionId: "done-before-listed" })
    .markedDone()
    .please();
  shown.answer(
    makeMe.aMachineAnswer
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(
            reporting()
              .withId(asked.id)
              .launched(marked.session)
              .settledAt("2026-11-25T09:00:00Z")
              .please(),
          )
          .owned(false)
          .running(false)
          .please(),
      )
      .observingDone(marked)
      .please(),
    2,
  );
  await expect.poll(() => shown.presentTerminal.mock.calls).toHaveLength(1);
  await expect.poll(needed).toEqual([]);
});
