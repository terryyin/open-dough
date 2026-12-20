// Where a reader finds each part of the dashboard page, by the role and name
// the page gives it. Every journey looks the parts up here, so a part is named
// in one place; a session entry's parts are in ./sessionEntryParts.ts.

import type { Locator, Page } from "@playwright/test";
import { storyCardDoneClass } from "../src/storyCardDone.ts";

export function parts(page: Page) {
  const board = page.getByRole("region", { name: "Board" });
  const status = page.getByRole("status").and(page.locator(".read-status"));
  const direction = page.getByRole("region", { name: "Near-future direction" });
  const banner = page.getByRole("banner");
  // A terminal can cover the Board while a journey checks startup has ended.
  const dashboardActions = page.locator(".dashboard-actions");
  return {
    banner,
    // Compact title control where the tab list no longer fits the banner.
    projectCompact: banner.getByRole("combobox", {
      name: "Project",
      exact: true,
    }),
    project: page.getByRole("radiogroup", { name: "Project" }),
    // Recent stories on the action row names the selection.
    recentStories: dashboardActions.getByRole("button", {
      name: /^Recent stories/,
    }),
    // The review content, in place of the Board.
    intent: page.getByRole("main", { name: "Intent", exact: true }),
    openingTerminal: page.getByRole("region", { name: "Opening terminal" }),
    loadingView: (message: string) =>
      page.getByRole("status").filter({ hasText: message }),
    reloadView: () =>
      page.getByRole("button", { name: "Reload dashboard" }).click(),
    board,
    backlog: board.getByRole("region", { name: "Backlog", exact: true }),
    taken: board.getByRole("region", { name: "Taken", exact: true }),
    direction,
    directionToggle: page.locator(".direction summary"),
    // The direction's text, shown only while the direction is open.
    directionText: direction.locator("p"),
    dashboardActions,
    dashboardLaunchProblem: dashboardActions.locator(".launch-problem"),
    // The row holding the direction and the project's maintenance status.
    projectActions: page.locator(".project-actions"),
    // The selected project's sessions launched from this dashboard.
    recentlyDone: page.getByRole("region", {
      name: "Recently done",
      exact: true,
    }),
    // Startups the page still reconciles with published story state; it
    // leaves once none does, moving what the Board shows below it.
    startupRecovery: page.getByRole("region", {
      name: "Startup recovery",
      exact: true,
    }),
    problem: page.getByRole("alert"),
    // The read status is always on the page, so that a change of its text is
    // spoken; it says what the latest read is doing or what it read.
    status,
    // After a successful read, the status announces the short revision (first
    // 7 characters). Use `problem` after failures instead; while a read is
    // held or only a standing rate limit is shown, the status names no
    // revision.
    readRevision: status,
    // Retrieval <time> the status announces with that successful read.
    retrievedAt: status.locator("time"),
    // That status only while it says a read is under way.
    reading: status.filter({ hasText: "Reading published work" }),
    notice: page.locator(".page-header > .announcement[aria-live='polite']"),
    // Former actions-row success log for a started ad hoc session. Absent
    // after a quiet successful Start; kept so journeys can assert that.
    adHocStarted: page
      .getByRole("log")
      .filter({ hasText: "Ad hoc session started" }),
  };
}

// Short revision form the product says in a sentence (status, alerts, progress).
export { shortRevision } from "../src/publishedWork.ts";

// What a column's header says of how many entries it holds, such as
// "35 entries" or "Entry count incomplete".
export const columnCountOf = (column: Locator) =>
  column.locator(".column-count");

// A standalone session entry, named for its launch's workflow and title.
export const standaloneSessionName = (workflow: string, title: string) =>
  `${workflow} session for ${title}`;

// A card's session entries, newest first.
export const storyCardSessions = (card: Locator) =>
  card.getByRole("list", { name: "Sessions" }).getByRole("article");

// An unfinished card's Done history disclosure (`./StoryCardDoneSessions.tsx`).
export const storyCardDoneDisclosure = (card: Locator) =>
  card.locator(`details.${storyCardDoneClass}`);

// What a card says of how many of its sessions need attention, when any do.
export const storyCardAttentionOf = (card: Locator) =>
  card.getByText(/^\d+ sessions? needs? attention$/);

// A card's session entry, named for its launch's workflow.
export const storyCardSessionName = (workflow: string) => `${workflow} session`;

// A card's entry for its session in this workflow.
export const storyCardSessionOf = (card: Locator, workflow: string) =>
  storyCardSessions(card).and(
    card.page().getByRole("article", {
      name: storyCardSessionName(workflow),
      exact: true,
    }),
  );

// What a card says of its sessions' unread reports, when any are unread.
export const storyCardUnreadReportsOf = (card: Locator) =>
  card.locator(".story-card-unread-reports");

// The agent roster: its members, one member by its agent's name, the card
// portrait that opens the roster at an agent, and the way back to the
// stories.
export function rosterParts(page: Page) {
  const roster = page.getByRole("region", { name: "Agent roster" });
  const members = roster.getByRole("listitem");
  return {
    roster,
    members,
    member: (agent: string) =>
      members.filter({
        has: page.getByRole("heading", { name: agent, exact: true }),
      }),
    opener: (agent: string) =>
      page.getByRole("button", { name: `Show ${agent} in the agent roster` }),
    back: roster.getByRole("button", { name: "Back to stories" }),
  };
}
