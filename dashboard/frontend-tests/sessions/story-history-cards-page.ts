// A Board whose Done story, marked reviewed between its two sessions, stands
// beside a queued story with one Done session, on a machine the case holds or
// fails.
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import {
  doneSessionOf,
  reviewCard,
  reviewStateStore,
  storyA,
} from "../stories/recently-done-review-state-mount-page.ts";
import { historyAnsweringMachine } from "./history-answering-machine.ts";

export const queued = story("Cache the build", 951);
export const taken = story("Tidy the changelog", 952);

export const cardsMachine = () =>
  historyAnsweringMachine(
    makeMe.aMachineAnswer
      .observingUnavailable(
        doneSessionOf(storyA, "before-the-mark", 30),
        doneSessionOf(storyA, "after-the-mark", 10),
      )
      .observingDone(doneSessionOf(queued, "queued-done", 20))
      .please(),
  );

export async function mountCards(machine: BoardFrameMachine) {
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...storyA, completedAt: minutesAgo(40) })
        .please(),
    ])
    .please();
  const work = boardWork([queued], { done, taken: [taken] });
  await mountBoardFrame(
    { ...work, done: { ...done, revision: work.revision } },
    { width: 2400, height: 900 },
    "stories",
    machine,
    {
      awaitSessionsRead: false,
      done: doneReads,
      reviewStates: reviewStateStore(
        { "open-dough": [storyA.identity] },
        { [storyA.identity]: minutesAgo(20) },
      ).read,
    },
  );
  return reviewCard(storyA.title);
}
