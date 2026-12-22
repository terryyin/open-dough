// Done disclosure on an unfinished story card: collapsed count with no
// session cards mounted, expand and collapse for keyboard, no control when the
// story holds no Done sessions, and the same completed session card a Recently
// done story card shows.
import { createElement } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { inertPageSessions } from "./inert-page-sessions.ts";
import { SessionsOnPage } from "../../src/pageSessions.ts";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { StoryCardDoneSessions } from "../../src/StoryCardDoneSessions.tsx";
import { DoneStoryCard } from "../../src/DoneStoryCard.tsx";
import { adHocLaunches } from "../launches/ad-hoc-launch-page.ts";
import type { LaunchWithState } from "../../src/agentLaunch.ts";
import { sessionKey } from "../../src/sessionReference.ts";
import { doneDisclosure } from "./story-card-done-disclosure-page.ts";

const story = {
  identity: "SEED-414#review-done-sessions",
  title: "Review done sessions",
};

function doneSession(sessionId: string, minutesAgo: number): LaunchWithState {
  const launchedAt = new Date(Date.now() - minutesAgo * 60_000).toISOString();
  return makeMe.anObservedLaunch
    .of(
      makeMe.aLaunchRecord
        .executing(story)
        .launchedAt(launchedAt)
        .inClaudeSession({ sessionId })
        .markedDoneAt(launchedAt)
        .please(),
    )
    .withSessionState(makeMe.aSessionState.retained("working").please())
    .please();
}

const cardFacts = () => ({
  story: story.identity,
  project: "Open Dough",
  sourceId: "open-dough",
  launches: adHocLaunches(),
});

async function mountDisclosure(
  sessions: readonly LaunchWithState[],
  ...alongside: ReturnType<typeof createElement>[]
) {
  await mountComponent(
    createElement(PageReadsOnPage, {
      reads: pageReadsSupplying({}),
      children: createElement(ProjectsOnPage, {
        projects: [],
        replaceProjects: () => undefined,
        children: createElement(
          SessionsOnPage,
          { value: inertPageSessions },
          createElement(StoryCardDoneSessions, { sessions, ...cardFacts() }),
          ...alongside,
        ),
      }),
    }),
  );
}

// A session card as the developer reads it: its visible text and the names of
// its actions.
const cardReading = (card: Element) => ({
  text: (card as HTMLElement).innerText,
  actions: [...card.querySelectorAll("button")].map(
    (button) => button.getAttribute("aria-label") ?? button.textContent,
  ),
});

test("two Done sessions collapse to a count of two, expand into accessible rows, and collapse again under the disclosure", async () => {
  const older = doneSession("done-older", 2);
  const newer = doneSession("done-newer", 1);
  await mountDisclosure([older, newer]);
  const disclosure = await doneDisclosure().showsCollapsedCount(2);
  await disclosure.toggle();
  await disclosure.showsRows([
    sessionKey(newer.session),
    sessionKey(older.session),
  ]);
  await disclosure.toggle();
  await disclosure.showsCollapsedCount(2);
  await disclosure.keepsFocusOnSummary();
});

test("a collapsed Done history mounts no session cards", async () => {
  const done = doneSession("done-collapsed", 1);
  await mountDisclosure([done]);
  await doneDisclosure().showsCollapsedCount(1);
  expect(page.getByRole("article").all()).toHaveLength(0);
});

test("a Done history and a Recently done story card show one session on the same card", async () => {
  const done = doneSession("done-in-both", 1);
  const { story: identity, ...facts } = cardFacts();
  await mountDisclosure(
    [done],
    createElement(DoneStoryCard, {
      identity,
      completedAt: done.doneAt ?? "",
      story: undefined,
      said: undefined,
      sessions: [done],
      followUps: [],
      awaitsSessions: false,
      selected: false,
      onSelect: () => undefined,
      publishedOf: () => undefined,
      publishedOnly: [],
      ...facts,
    }),
  );
  // The Recently done card's session also reads "Done"; the Done history,
  // mounted first, holds the first.
  await userEvent.click(page.getByText("Done", { exact: true }).first());
  const cards = page.getByRole("article", { name: "Execution session" });
  await expect.poll(() => cards.all()).toHaveLength(2);
  const [inHistory, inRecentlyDone] = cards
    .all()
    .map((card) => cardReading(card.element()));
  expect(inRecentlyDone).toEqual(inHistory);
});

test("a story with no Done sessions renders no disclosure", async () => {
  await mountDisclosure([]);
  await doneDisclosure().isAbsent();
});
