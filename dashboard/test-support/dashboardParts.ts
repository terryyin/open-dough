// Where a reader finds each part of the dashboard page, by the role and name
// the page gives it. Every journey looks the parts up here, so a part is named
// in one place.

import { expect, type Locator, type Page } from "@playwright/test";
import { storyCardDoneClass } from "../src/storyCardDone.ts";
import { storyCardWorkingClass } from "../src/storyCardLiveWork.ts";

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
    notice: page.locator("[aria-live='polite']"),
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

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A story's Done session entries wherever the Board places them: in its
// unfinished card's Done history, or in Recently done, standalone or inside
// its done card. Optionally narrowed by the native id of the session it shows
// or by visible text. Placement is proved by `../src/columnSessions.ts`'s tests.
// A collapsed Done history mounts no entries; `shownDoneSessionEntriesOf`
// opens it. Inside its done card, a story's own session is named for its
// workflow alone.
export const doneSessionEntriesOf = (
  page: Page,
  story: string,
  narrowed?: string | RegExp,
) => {
  const { backlog, taken, recentlyDone } = parts(page);
  const named = { name: story, exact: true };
  const all = storyCardDoneDisclosure(
    backlog.getByRole("article", named).or(taken.getByRole("article", named)),
  )
    .getByRole("list", { name: "Done history", includeHidden: true })
    .getByRole("article", { includeHidden: true })
    .or(
      recentlyDone.getByRole("article", {
        name: new RegExp(`${escaped(standaloneSessionName("", story))}$`),
      }),
    )
    .or(
      recentlyDone
        .getByRole("article", named)
        .getByRole("list", { name: "Sessions", exact: true })
        .getByRole("article", { name: / session$/ }),
    );
  if (typeof narrowed !== "string")
    return narrowed ? all.filter({ hasText: narrowed }) : all;
  return all.and(page.locator(showingSession(narrowed)));
};

// Those entries once present, opening a collapsed Done history that holds
// them so they are shown.
export async function shownDoneSessionEntriesOf(
  page: Page,
  story: string,
  narrowed?: string | RegExp,
) {
  const entries = doneSessionEntriesOf(page, story, narrowed);
  const { board } = parts(page);
  const collapsed = storyCardDoneDisclosure(
    board.getByRole("article", { name: story, exact: true }),
  ).and(page.locator("details:not([open])"));
  await entries.or(collapsed).first().waitFor({ state: "attached" });
  if ((await collapsed.count()) > 0) await collapsed.locator("summary").click();
  await entries.first().waitFor({ state: "attached" });
  return entries;
}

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

// Every session entry within a scope: a column, a card, or Recently done.
export const sessionEntriesIn = (scope: Locator) =>
  scope.locator(".session-entry");

// The entry within a scope that shows a session, named by its key
// (`claude:<native id>`) or by its native id alone; the Board shows each
// session once.
const showingSession = (session: string) =>
  `[data-shows-session="${session}"], [data-shows-session$=":${session}"]`;
export const sessionEntryShowing = (scope: Locator, session: string) =>
  scope.locator(showingSession(session));

// The state words a session entry shows, on a card, in Done history, or in
// Recently done.
export const sessionStateOf = (entry: Locator) =>
  entry.locator(".session-state");

// An ongoing session on its story's card reads Working only by that card's
// moving border (`../src/storyCardLiveWork.ts`), with no state words; every
// other entry, and every other state, reads its words.
export const workingByCardBorder = Symbol("Working by its card's border");
export type SessionReading = string | typeof workingByCardBorder;

// What an ongoing entry on its story's card reads for the state `words`.
export const onItsStoryCard = (words: string): SessionReading =>
  words === "Working" ? workingByCardBorder : words;

// The entry reads `reading`: its card's moving border, or its state's words.
export async function expectSessionReads(
  entry: Locator,
  reading: SessionReading,
  options?: { readonly timeout: number },
) {
  if (reading !== workingByCardBorder) {
    await expect(sessionStateOf(entry)).toHaveText(reading, options);
    return;
  }
  await expect(
    entry.locator(
      `xpath=ancestor-or-self::article[contains(concat(' ', @class, ' '), ' ${storyCardWorkingClass} ')]`,
    ),
  ).toHaveCount(1, options);
  await expect(sessionStateOf(entry)).toHaveCount(0, options);
}

// The unread-report words a session entry shows beside its state.
export const sessionUnreadReportOf = (entry: Locator) =>
  entry.locator(".session-unread-report");

// The problem an entry says its last action, such as Recover, came to.
export const sessionProblemOf = (entry: Locator) =>
  entry.locator(".launch-problem");

// The native id of the session an entry shows, on a card or in Recently done.
export async function sessionNamedBy(record: Locator): Promise<string> {
  const key = await record.evaluate((element) =>
    (
      element.closest("[data-shows-session]") ??
      element.querySelector("[data-shows-session]")
    )?.getAttribute("data-shows-session"),
  );
  return key?.slice(key.indexOf(":") + 1) ?? "?";
}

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
