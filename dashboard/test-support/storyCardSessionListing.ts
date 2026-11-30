// Queued cards and their session entries through published membership changes.
import type { Locator, Page } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import {
  expectMembership,
  storyCardSessionName,
  storyCardSessions,
  parts,
  sessionEntryShowing,
} from "./dashboardPage.ts";
import { sessionAction } from "./support/sessionEntryDisclosure.ts";
import {
  notRefinedStory,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "./launchJourney.ts";
import { openStoryColumnsJourney, type Workflow } from "./storyColumnsPage.ts";
import { openTerminalControl } from "./terminalScreenPage.ts";
import { storyCard } from "./storyCardControls.ts";

export function storyCardSessionListing(
  page: Page,
  card: (title: string) => Locator,
  listed: ReadonlyMap<
    string,
    readonly { workflow: Workflow; session: string; key: string }[]
  >,
) {
  const { board, taken, recentlyDone: recent } = parts(page);
  const expectUnique = (key: string) =>
    Promise.all([
      expect(sessionEntryShowing(board, key)).toHaveCount(1),
      expect(sessionEntryShowing(recent, key)).toHaveCount(0),
    ]);
  // Every shown card lists exactly its own open sessions, newest first, each
  // once on the board and not in Recently done. Reading the settled page
  // changes nothing, so those checks run together; each entry's actions are
  // then opened and checked one entry at a time, as a person would. A Taken
  // story's current terminal, its newest session's here, is the selected
  // story's action, so that entry has no Open terminal and every other entry
  // offers its own.
  return async (shownTitles: readonly string[] = [...listed.keys()]) => {
    const shown = await Promise.all(
      shownTitles.map(async (title) => ({
        entries: storyCardSessions(card(title)),
        own: listed.get(title) ?? [],
        onTaken: (await storyCard(taken, title).count()) > 0,
      })),
    );
    await Promise.all(
      shown.map(({ entries, own }) => expect(entries).toHaveCount(own.length)),
    );
    const each = shown.flatMap(({ entries, own, onTaken }) =>
      own.map((session, index) => ({
        entry: entries.nth(index),
        current: onTaken && index === 0,
        ...session,
      })),
    );
    await Promise.all(
      each.flatMap(({ entry, current, workflow, session, key }) => [
        expect(entry).toHaveAccessibleName(storyCardSessionName(workflow)),
        expect(entry).toContainText(`Session ${session}`),
        expect(entry).toContainText(`${workflow} started in Claude Code`),
        current
          ? expect(openTerminalControl(entry)).toHaveCount(0)
          : expect(openTerminalControl(entry)).toBeVisible(),
        expectUnique(key),
      ]),
    );
    for (const { entry } of each) {
      await expect(await sessionAction(entry, "Mark as done")).toBeVisible();
    }
  };
}

export const queuedStories = [takenStory, readyStory, notRefinedStory];

// Opens origin's queued revision, every story in Backlog; `card` finds its
// story in whichever column shows it.
export async function openQueuedStoryCards(
  page: Page,
  columnsJourney: StoryColumnsJourney,
) {
  const opened = await openStoryColumnsJourney(page, columnsJourney);
  const card = (title: string) =>
    parts(page).board.getByRole("article", { name: title, exact: true });
  await expectMembership(page, { taken: [], backlog: queuedStories });
  await opened.settled();
  return { ...opened, card };
}

// Matches an accessible description that contains this note word for word.
export const describedBy = (note: string) =>
  new RegExp(note.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

// Every Start on these cards is disabled and its description contains the
// caller's open-session note. Read together: checking a Start action changes
// nothing on the page.
// One story at a time, because reaching a story's Starts selects it.
export async function expectStartsBlocked(
  action: (title: string, workflow: Workflow) => Promise<Locator>,
  titles: readonly string[],
  note: string,
) {
  for (const title of titles)
    for (const workflow of ["Execution", "Refinement"] as const) {
      const start = await action(title, workflow);
      await expect(start).toBeDisabled();
      await expect(start).toHaveAccessibleDescription(describedBy(note));
    }
}
