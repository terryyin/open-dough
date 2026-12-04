// Session history mounted in Review changes with no story selected, its
// history read boundary answering each page in turn, and, when given, the
// review boundary its opened comparisons read.
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  inertCiReads,
  mainPassed,
} from "../intent/intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "../intent/intent-revision-fixtures.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import type { ReviewSource } from "../../src/reviewSource.ts";
import type {
  SessionHistoryAnswer,
  SessionHistoryPage,
} from "../../src/sessionHistoryReadSource.ts";

export const pin = "c".repeat(40);
export const continuation = "d".repeat(40);

// The history read boundary answering each page in turn, and the pages asked.
export function historyAnswering(...answers: readonly SessionHistoryAnswer[]) {
  const asked: (SessionHistoryPage | undefined)[] = [];
  return {
    asked,
    sessionHistory: {
      readPage: (...[, page]: [unknown, SessionHistoryPage | undefined]) => {
        asked.push(page);
        const answer = answers[asked.length - 1];
        return answer === undefined
          ? Promise.reject(new Error("No further history page"))
          : Promise.resolve(answer);
      },
    },
  };
}

export async function mountReview(
  history: ReturnType<typeof historyAnswering>,
  viewport = { width: 1000, height: 700 },
  review?: ReviewSource,
) {
  await mountBoardFrame(
    boardWork([], { revision: "b".repeat(40) }),
    viewport,
    "stories",
    {},
    {
      intentReads: intentReadsPublishing(
        makeMe.anIntentLocationsAnswer.please(),
        {},
      ),
      ci: inertCiReads({ readStatus: () => Promise.resolve(mainPassed) }),
      sessionHistory: history.sessionHistory,
      ...(review === undefined ? {} : { review }),
    },
  );
}
