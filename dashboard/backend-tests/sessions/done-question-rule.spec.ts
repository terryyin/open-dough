// What Mark as done says first (../../src/sessionShown.ts `unfinishedIntention`):
// nothing for a `completed` report on a session neither working nor waiting
// for input, else one statement for the most pressing situation. Cursor's
// held-screen words count as working and waiting. A pure reading of one
// record; the page journeys are ./agent-launch-done-question*.spec.ts.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { CompletionReport } from "../../src/completionReport.ts";
import type { SessionState } from "../../src/launchRecord.ts";
import { unfinishedIntention } from "../../src/sessionShown.ts";

const stillWorking =
  "This session is still working. Marking it done asks it to stop.";
const waitingForInput = "This session is waiting for your input.";

// Cursor's held screens are literal words, so a changed Cursor label fails here.
const cases: readonly {
  readonly reading: string;
  readonly sessionState: SessionState;
  readonly outcome?: CompletionReport["outcome"];
  readonly says: string | undefined;
}[] = [
  {
    reading: "idle Claude, completed",
    sessionState: makeMe.aSessionState.loaded("review").please(),
    outcome: "completed",
    says: undefined,
  },
  {
    reading: "Cursor at the follow-up prompt, completed",
    sessionState: makeMe.aSessionState
      .unknown("at the follow-up prompt")
      .please(),
    outcome: "completed",
    says: undefined,
  },
  {
    reading: "Cursor held working, completed",
    sessionState: makeMe.aSessionState.unknown("working").please(),
    outcome: "completed",
    says: stillWorking,
  },
  {
    reading: "Cursor held waiting for an answer, completed",
    sessionState: makeMe.aSessionState
      .unknown("waiting for an answer")
      .please(),
    outcome: "completed",
    says: waitingForInput,
  },
  {
    reading: "Claude waiting, unfinished",
    sessionState: makeMe.aSessionState.loaded("waiting").please(),
    outcome: "unfinished",
    says: waitingForInput,
  },
  {
    reading: "idle Claude, unfinished",
    sessionState: makeMe.aSessionState.loaded("review").please(),
    outcome: "unfinished",
    says: "This session reported unfinished work.",
  },
  {
    reading: "idle Claude, no report",
    sessionState: makeMe.aSessionState.loaded("review").please(),
    says: "This session has not reported its work complete. It reads Ready for review.",
  },
  {
    reading: "unavailable, no report",
    sessionState: makeMe.aSessionState.unavailable().please(),
    says: "This session has not reported its work complete. It reads Session unavailable.",
  },
];

for (const { reading, sessionState, outcome, says } of cases) {
  test(`Mark as done says ${says === undefined ? "nothing" : `"${says}"`} for ${reading}`, () => {
    expect(
      unfinishedIntention({
        sessionState,
        ...(outcome === undefined
          ? {}
          : {
              completion: makeMe.aCompletionReport
                .withOutcome(outcome)
                .please(),
            }),
      }),
    ).toBe(says);
  });
}
