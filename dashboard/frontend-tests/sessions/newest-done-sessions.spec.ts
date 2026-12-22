// Which Done sessions the Sessions sidebar may list from what the page has
// read (../../src/newestDoneSessions.ts), and how many there are in all.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { newestDoneSessions } from "../../src/newestDoneSessions.ts";

const done = (title: string, completed: number, source = "open-dough") =>
  makeMe.anObservedLaunch
    .of(
      makeMe.aLaunchRecord
        .adHoc({ title, source })
        .inClaudeSession({ sessionId: title })
        .markedDoneAt(minutesAgo(completed))
        .please(),
    )
    .withSessionState(makeMe.aSessionState.retained("review").please())
    .please();
const titlesOf = ({ sessions }: ReturnType<typeof newestDoneSessions>) =>
  sessions.map(({ request }) => request.title);
const configured = (sourceId: string) => sourceId !== "removed";

test("a session read beyond the newest ones asked for is left out, and the counts say how many are kept", () => {
  const newest = newestDoneSessions({
    records: [done("for its story", 900), done("second", 2), done("first", 1)],
    latest: 2,
    doneCounts: { "open-dough": 40, doughnut: 5 },
    configured,
  });
  expect(titlesOf(newest)).toEqual(["first", "second"]);
  expect(newest).toMatchObject({ kept: 45, unlisted: 0 });
});

test("sessions of a project no longer configured are neither listed nor counted, and say how many of them were read", () => {
  const newest = newestDoneSessions({
    records: [done("first", 1, "removed"), done("second", 2)],
    latest: 2,
    doneCounts: { "open-dough": 40, removed: 7 },
    configured,
  });
  expect(titlesOf(newest)).toEqual(["second"]);
  expect(newest).toMatchObject({ kept: 40, unlisted: 1 });
});

test("a read of every session keeps what the page changed since its counts", () => {
  const newest = newestDoneSessions({
    records: [done("just marked", 0)],
    latest: 40,
    doneCounts: {},
    configured,
  });
  expect(titlesOf(newest)).toEqual(["just marked"]);
  expect(newest.kept).toBe(1);
});
