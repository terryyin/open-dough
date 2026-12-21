// Reading one recorded session again (../../src/launchRecordActions.ts) names
// the Done history the page's views need, so a session still Done is answered
// and its listing replaced.
import { createElement, useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { useLaunchRecordActions } from "../../src/launchRecordActions.ts";
import { storyHistoryKey } from "../../src/sessionHistory.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { boardFrameMachineSessions } from "../navigation/board-frame-machine-sessions.ts";

const identity = "SEED-613#reopened";
const doneAt = (minutes: number): LaunchWithState =>
  makeMe.anObservedLaunch
    .of(
      makeMe.aLaunchRecord
        .executing({ identity, title: "Reopened story" })
        .inClaudeSession({ sessionId: "reopened" })
        .markedDoneAt(minutesAgo(minutes))
        .please(),
    )
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();

const listed = doneAt(30);
const kept = doneAt(5);
const machine = boardFrameMachineSessions({
  answer: makeMe.aMachineAnswer.observing(kept).please(),
});
const needed = {
  keys: new Set([storyHistoryKey(listed.request.source, identity)]),
  latest: 0,
};

function Listed() {
  const [records, setRecords] = useState<readonly LaunchWithState[]>([listed]);
  const [deletedAt] = useState(() => ({ current: new Map<string, number>() }));
  const { readSession } = useLaunchRecordActions({
    requests: machine,
    neededHistory: () => needed,
    setRecords: (...[, change]) => {
      setRecords(change);
    },
    setFacts: () => undefined,
    deletedAt,
  });
  return createElement(
    "button",
    {
      onClick: () => {
        void readSession(listed);
      },
    },
    records[0]?.doneAt,
  );
}

test("a session still Done is read again with the page's history and its listing replaced", async () => {
  await mountComponent(createElement(Listed));
  const shown = page.getByRole("button");
  await expect.element(shown).toHaveTextContent(listed.doneAt ?? "");

  await shown.click();

  await expect.element(shown).toHaveTextContent(kept.doneAt ?? "");
});
