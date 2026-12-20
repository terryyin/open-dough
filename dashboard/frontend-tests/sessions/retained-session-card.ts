// One published Done story with a retained ad hoc session.
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { retainedSessionReadSchema } from "../../src/machineSessionsRevision.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { sessionsReading } from "./session-card-mount.ts";

// The page sees only the fields accepted by the scoped reader.
export const foundSession = (record: LaunchRecord) =>
  retainedSessionReadSchema.parse({ kind: "found", record });

export function heldSession(record: LaunchRecord) {
  let answer = () => {};
  const pending = new Promise<ReturnType<typeof foundSession>>((resolve) => {
    answer = () => {
      resolve(foundSession(record));
    };
  });
  return { pending, answer };
}

export function retainedSessionCard(storyTitle: string) {
  const owner = story(storyTitle, 608);
  const completed = makeMe.aDoneRecord
    .completed({ ...owner, completedAt: minutesAgo(5) })
    .please();
  const catalog = makeMe.aDoneCatalog.holding([completed]).please();
  const scope = { host: "claude", sessionId: "retained-session" };
  const session = (title: string) =>
    makeMe.aLaunchRecord
      .adHoc({ instruction: title, title, storyIdentity: owner.identity })
      .inClaudeSession({ sessionId: scope.sessionId })
      .launchedAt(minutesAgo(30))
      .markedDoneAt(minutesAgo(5));
  const observed = (record: LaunchRecord) =>
    makeMe.anObservedLaunch
      .of(record)
      .withSessionState(makeMe.aSessionState.unavailable().please())
      .please();
  return {
    owner,
    scope,
    session,
    observed,
    published: boardWork([], {
      revision: catalog.done.revision,
      done: catalog.done,
    }),
    done: catalog.doneReads,
    reading: sessionsReading,
  };
}
