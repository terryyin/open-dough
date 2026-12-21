// Where a reader finds a session entry and what it reads: an entry by the
// session it shows, its state words or its card's moving border, its unread
// report and problem, and a story's Done entries wherever the Board places
// them. The page's other parts are in ./dashboardParts.ts.

import { expect, type Locator, type Page } from "@playwright/test";
import { storyCardWorkingClass } from "../src/storyCardLiveWork.ts";
import {
  parts,
  standaloneSessionName,
  storyCardDoneDisclosure,
} from "./dashboardParts.ts";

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
// Those of `entries` that are themselves the entry showing the session, where
// a journey already holds the entries rather than a scope around them.
export const entryShowing = (entries: Locator, session: string) =>
  entries.and(entries.page().locator(showingSession(session)));

type OpeningSetting = readonly [requested: string, openingTurn: string];

export async function expectCloudOpeningSettings(
  entry: Locator,
  settings: { readonly model: OpeningSetting; readonly effort: OpeningSetting },
) {
  const table = entry.getByRole("table", { name: "Cloud opening settings" });
  await expect(table.getByRole("columnheader")).toHaveText([
    "Setting",
    "Requested",
    "Opening turn",
  ]);
  const row = (name: string) =>
    table.getByRole("row").filter({
      has: entry.page().getByRole("rowheader", { name, exact: true }),
    });
  await expect(row("Model").getByRole("cell")).toHaveText(settings.model);
  await expect(row("Reasoning effort").getByRole("cell")).toHaveText(
    settings.effort,
  );
}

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

// What a Done entry says when its session was only marked done here.
export const localDoneWording =
  "Done is a dashboard-local name only; marking it done did not stop the native session.";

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
  return entryShowing(all, narrowed);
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
