// One published Done story with a retained ad hoc session.
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { sessionsReading } from "./session-card-mount.ts";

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
    reading: (revision: string, ...listed: ReturnType<typeof observed>[]) => ({
      ...sessionsReading(revision, ...listed),
      historyRevision: revision,
    }),
  };
}
