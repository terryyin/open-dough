// A session the page is to show in Recently done, which no read has listed,
// is absent only once its story's Done sessions are read; one already read is
// absent at once when the done catalog lacks its story
// (../../src/recentlyDoneDestination.ts).
import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { useDestinationAnswer } from "../../src/recentlyDoneDestination.ts";
import { useRecentlyDoneRange } from "../../src/recentlyDoneRange.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";

const wanted = makeMe.aLaunchRecord
  .executing({ identity: "SEED-612#unread", title: "Unread story" })
  .inClaudeSession({ sessionId: "unlisted" })
  .markedDone()
  .please();

function Destination({
  awaited,
  records = [],
}: {
  awaited: boolean;
  records?: readonly LaunchWithState[];
}) {
  const range = useRecentlyDoneRange("open-dough");
  useDestinationAnswer({
    range,
    sourceId: "open-dough",
    records,
    sessionsSettled: true,
    done: {
      status: "catalogued",
      revision: "a".repeat(40),
      records: [],
      unreadable: [],
    },
    listed: [],
    settled: () => true,
    awaits: () => awaited,
  });
  const { destination } = range;
  return createElement(
    "button",
    {
      onClick: () => {
        range.demand(wanted);
      },
    },
    destination === undefined ? "none" : range.answerOf(destination.id),
  );
}

test("an unlisted session is pending while its story's sessions are being read, and absent once they are", async () => {
  const { rerender } = await mountComponent(
    createElement(Destination, { awaited: true }),
  );
  const shown = page.getByRole("button");
  await shown.click();
  await expect.element(shown).toHaveTextContent("pending");

  rerender(createElement(Destination, { awaited: false }));

  await expect.element(shown).toHaveTextContent("absent");
});

test("an open session of a story the done catalog lacks is absent while that story's Done sessions are still being read", async () => {
  const open = makeMe.anObservedLaunch
    .of(
      makeMe.aLaunchRecord
        .executing({ identity: "SEED-612#unread", title: "Unread story" })
        .inClaudeSession({ sessionId: "unlisted" })
        .please(),
    )
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();
  await mountComponent(
    createElement(Destination, { awaited: true, records: [open] }),
  );
  const shown = page.getByRole("button");

  await shown.click();

  await expect.element(shown).toHaveTextContent("absent");
});
