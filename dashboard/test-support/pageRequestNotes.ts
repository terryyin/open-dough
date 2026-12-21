// What a dashboard page asks of the local boundary, as the page itself notes
// it (./pageRequestNoting.ts): the page times of its revision checks, the
// requests, reads and done marks still unanswered, the message turns on
// which it acts, and one pace of page time let pass once its requests are
// answered. See ./autoRefreshJourney.ts and ./dashboardPage.ts.

import type { Page } from "@playwright/test";
import { agentLaunchEndpoint } from "../src/agentLaunch.ts";
import {
  retainedSessionScope,
  sessionsAttemptAudience,
  sessionsAttemptParameter,
  sessionsAudienceParameter,
} from "../src/machineSessionsRevision.ts";
import { checkIntervalMs } from "../src/revisionCheckSchedule.ts";
import {
  noteRequestsInOpenPage,
  type PageScripts,
  type RequestsNoted,
} from "./pageRequestNoting.ts";

export { isCheck, noteRequestsInEveryPage } from "./pageRequestNoting.ts";

type UnansweredNote = Exclude<
  keyof RequestsNoted,
  "revisionChecksAskedAt" | "requestsSettled"
>;

// Runs in the page: gives it its message turns, and says how many of its
// requests had been answered before them (`RequestsNoted`).
async function turnsInPage(): Promise<number | undefined> {
  const settled = (window as RequestsNoted & typeof window).requestsSettled;
  for (let turn = 0; turn < 3; turn += 1) {
    await new Promise<void>((done) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        done();
      };
      channel.port2.postMessage(undefined);
    });
  }
  return settled;
}

// Gives the page its message turns: the page's own work runs on them, and
// the paused page clock does not hold them back, so a few of them let it act
// on what just happened -- commit a change, or send the request a step or an
// answer led to.
export async function givePageItsTurns(page: Page): Promise<void> {
  await page.evaluate(turnsInPage);
}

// Waits, with page time standing still, until the page has sent every
// request it is going to send without more page time passing, and every
// request it has sent is answered: the local boundary asks `gh` only while
// it answers the page, so after this no `gh` call is on its way.
export async function untilPageRequestsAnswered(page: Page): Promise<void> {
  await untilNotedAnswered(page, "requestsUnanswered");
}

// Waits as `untilPageRequestsAnswered` does, but for the waits the page holds
// open on a running launch attempt's next change: a revision check, or a read
// of the machine's sessions, is waited for with the reads it leads to.
export async function untilPageAnsweredButChangeWaits(
  page: Page,
): Promise<void> {
  await untilNotedAnswered(page, "requestsUnansweredButChangeWaits");
}

// With the page clock paused (`pausePageClockAt` in ./dashboardTest.ts),
// lets one steady pace of page time pass once every request the page has
// sent is answered, but for the waits it holds open on a running launch
// attempt's next change: each recurring ask -- the revision check and the
// read of the machine's sessions -- is then asked anew, after what the
// journey has already seen change outside the page, without waiting a real
// pace.
export async function passCheckPace(page: Page): Promise<void> {
  await untilPageAnsweredButChangeWaits(page);
  await page.clock.runFor(checkIntervalMs);
}

// Waits until every read the page has sent the local read boundary, its
// revision checks aside, is answered, and the answers have led to no further
// read: what the page shows can then come from nothing still on its way. A
// revision check is left alone, so a journey holding GitHub's listing can
// still wait here. A page whose requests are not noted has nothing to wait
// for.
export async function untilPageReadsAnswered(page: PageScripts): Promise<void> {
  await untilNotedAnswered(page, "readsUnanswered");
}

// Waits until every read of the published work the page has sent is answered
// or has failed: the board, or the problem shown in their place, then come
// from nothing still on its way, so an expectation about a card is bounded by
// the page's rendering, not by how long GitHub took. A journey's first card
// check after an open waits here first (`expectMembership` and
// `expectSettledPage` in ./dashboardPage.ts). Reads of a card's detail are
// left alone, so a journey holding one still returns from here; one holding
// the published-work read itself returns once it lets that go.
//
// A page just opened has first to show something and read the project list
// before it sends that read, and its load does not wait for either. So the
// wait begins once the dashboard has put its first content on the page, after
// which its turns send the project list's read; that read is awaited with the
// published work's, and its answer leads to theirs. A page that notes no
// requests, or is not the dashboard's, has nothing to wait for.
export async function untilPublishedWorkRead(page: PageScripts): Promise<void> {
  await page.evaluate(async () => {
    const root = document.getElementById("root");
    if (
      (window as RequestsNoted & typeof window).publishedWorkReadsUnanswered ===
        undefined ||
      root === null ||
      root.hasChildNodes()
    ) {
      return;
    }
    await new Promise<void>((shown) => {
      const observer = new MutationObserver(() => {
        if (root.hasChildNodes()) {
          observer.disconnect();
          shown();
        }
      });
      observer.observe(root, { childList: true });
    });
  });
  await untilNotedAnswered(page, "publishedWorkReadsUnanswered");
}

// Waits until every done mark the page has sent the local launch boundary is
// answered or has failed, and the page has had its turns to act on the
// answer: a session leaving its card, or a panel closing, is then bounded by
// the page's rendering, not by how long the rename and the stop took. A
// press sends its mark before the page's next turn, so a wait begun after the
// press finds it. Reads on their way are left alone, so a journey holding one
// still returns from here; one holding the mark itself does not wait here.
export async function untilDoneMarkAnswered(page: Page): Promise<void> {
  await untilNotedAnswered(page, "doneMarksUnanswered");
}

// Opens the page at `address` and waits until the project list and the
// published-work read are answered. `reloadUntilRead` does the same after a
// reload. `expectMembership`, `expectSettledPage`,
// `expectProblemAndNoSnapshot`, and `expectNoSidewaysScrollAndWholeText`
// wait that way themselves, so a journey whose first check is one of them
// opens with `page.goto`. A journey holding the published-work read opens
// plainly and waits on what it holds.
export async function openUntilRead(page: Page, address = "/"): Promise<void> {
  await page.goto(address);
  await untilPublishedWorkRead(page);
}

export async function reloadUntilRead(page: Page): Promise<void> {
  await page.reload();
  await untilPublishedWorkRead(page);
}

// Lets `publish` move what origin publishes, then reloads as
// `reloadUntilRead` does. A revision check the page still awaits began its
// server's trunk check before the move, and the reloaded page's read would
// join that check and keep the earlier revision, so the move waits until
// every request the page has sent, its waits on a launch attempt's next
// change aside, is answered.
export async function reloadUntilReadAfter(
  page: Page,
  publish: () => void,
): Promise<void> {
  await untilPageAnsweredButChangeWaits(page);
  publish();
  await reloadUntilRead(page);
}

// Gives the page its turns until, after them, it holds no request of
// `unansweredNote` unanswered and none of its requests was answered since they began: an
// answer read while they ran, or just after them, gets turns of its own.
async function untilNotedAnswered(
  page: PageScripts,
  unansweredNote: UnansweredNote,
): Promise<void> {
  for (;;) {
    const settledBefore = await page.evaluate(turnsInPage);
    const answered = await page.evaluate(
      async ({ note, settled }) => {
        const noted = window as RequestsNoted & typeof window;
        const unanswered = [...(noted[note] ?? [])];
        if (unanswered.length === 0 && noted.requestsSettled === settled) {
          return true;
        }
        await Promise.all(unanswered);
        return false;
      },
      { note: unansweredNote, settled: settledBefore },
    );
    if (answered) {
      return;
    }
  }
}

// The page times of the revision checks the page has asked for so far.
async function checksAskedAt(page: Page): Promise<readonly number[]> {
  return page.evaluate(() => [
    ...((window as RequestsNoted & typeof window).revisionChecksAskedAt ?? []),
  ]);
}

// Runs `passing` from the current page time while noting the revision checks
// the page asks for; it can ask at which page times, since that start, they
// have been asked so far.
export async function whileNotingChecks<T>(
  page: Page,
  passing: (askedAfter: () => Promise<readonly number[]>) => Promise<T>,
): Promise<T> {
  await noteRequestsInOpenPage(page);
  const alreadyAsked = (await checksAskedAt(page)).length;
  const startedAt = await page.evaluate(() => Date.now());
  return passing(async () =>
    (await checksAskedAt(page))
      .slice(alreadyAsked)
      .map((askedAt) => askedAt - startedAt),
  );
}

// Keep unrecognized scopes visible alongside session and attempt requests.
export function watchScopedReads(page: Page) {
  const requested: (
    | { host: string | null; sessionId: string | null }
    | { attemptId: string | null }
    | { unexpected: string }
  )[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.method() !== "GET" || url.pathname !== agentLaunchEndpoint)
      return;
    const query = url.searchParams;
    const audience = query.get(sessionsAudienceParameter);
    if (audience === retainedSessionScope.audience)
      requested.push({
        host: query.get(retainedSessionScope.host),
        sessionId: query.get(retainedSessionScope.session),
      });
    else if (audience === sessionsAttemptAudience)
      requested.push({ attemptId: query.get(sessionsAttemptParameter) });
    else if (audience !== null) requested.push({ unexpected: request.url() });
  });
  return requested;
}
