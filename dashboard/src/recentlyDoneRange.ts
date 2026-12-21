// How many of Recently done's entries the developer has asked to see: the
// one requested prefix of its combined newest-first entries
// (`./recentlyDoneView.ts`), which alone decides which done records are read
// (`./doneDetails.ts`). It starts at the first ten and grows only when the
// developer asks for the next ten, or when a journey lands on a done entry
// beyond it; scrolling, resizing, and paging the columns ask for nothing. It
// is how the page presents the project, not anything read: it belongs to the
// project shown and starts again at ten for another project or a reload, or
// when the developer asks for the latest ten again. A refresh of the same
// project keeps it, and grows it only as far as the entry holding the
// keyboard there now stands (`HeldEntry`), until the keyboard leaves it.
//
// The page keeps one range (`./PageFrame.tsx`), so the journeys that end on
// a story or session's entry -- story references, the side panel's keyboard return
// (`./pageSidePanel.ts`) and a sidebar choice's reveal
// (`./sessionNavigation.ts`) -- ask it for their destination before they look
// for the entry (`sessionEntry`). The list answers each destination: it
// extends the range exactly through that entry, never shortening a longer
// one, and says it is reached once the entries through it are read, or that
// Recently done does not hold it. Only the newest destination is answered; an
// earlier one is superseded, as is any destination when the developer asks
// for the latest ten, so no answer read later extends the list again.
// An explicit Taken follow-up source reveal may also carry one catalogued
// older identity through this disposable range; Show latest 10 and a reload
// discard it. Ordinary semantic references do not.

import { createContext, useContext, useState } from "react";
import { launchSubject, type LaunchRecord } from "./agentLaunch.ts";
import { sessionKey } from "./sessionReference.ts";
import { untilOwnMove } from "./storyCardFocus.ts";

// How many entries the list starts with, and each reveal adds.
export const doneBatch = 10;

// A journey's destination: the story or session whose entry it lands on, in its
// project, and what the list answered about it.
type Destination = {
  readonly id: number;
  readonly sourceId: string;
  readonly entry: HeldEntry;
  // The story that places the entry, whose sessions must be read first.
  readonly story: string | undefined;
  readonly answer?: "reached" | "absent";
};

// The Recently done entry holding the keyboard: a done story's card, or a
// session's entry on a Done story's card.
export type HeldEntry =
  | { readonly story: string; readonly session?: never }
  | { readonly session: string; readonly story?: never };

const sameEntry = (one?: HeldEntry, other?: HeldEntry) =>
  one?.story === other?.story && one?.session === other?.session;

type Range = {
  readonly sourceId: string | undefined;
  readonly requested: number;
  readonly destination?: Destination | undefined;
  readonly held?: HeldEntry | undefined;
  // One catalogued Done identity an explicit older-source reveal included.
  readonly includeIdentity?: string | undefined;
  // Present after Show latest 10 collapses this page. A fresh window,
  // including a project return, leaves it unset.
  readonly collapsed?: boolean;
};

// Where a demanded destination stands: still being read, its entry shown,
// not in Recently done, or replaced by a newer destination.
export type DestinationAnswer = "pending" | "reached" | "absent" | "superseded";

let demands = 0;

// The latest ten of `sourceId`'s entries, with no destination.
const latestOf = (sourceId: string | undefined): Range => ({
  sourceId,
  requested: doneBatch,
});

// The page's one range, for the project whose stories it shows.
export function useRecentlyDoneRange(shownSource: string | undefined) {
  const [range, setRange] = useState<Range>(() => latestOf(shownSource));
  // Another project's stories start again at ten, and supersede any
  // destination still to be answered.
  if (shownSource !== undefined && range.sourceId !== shownSource) {
    setRange(latestOf(shownSource));
  }
  const { destination } = range;
  const demandEntry = (
    sourceId: string,
    entry: HeldEntry,
    story: string | undefined,
  ): number => {
    demands += 1;
    const id = demands;
    setRange((last) => ({
      ...last,
      destination: { id, sourceId, entry, story },
    }));
    return id;
  };
  // Answers the destination `id` with `answer`, or extends the range through
  // `through` entries while it is still read.
  const settle = (
    id: number,
    through: number,
    answer?: "reached" | "absent",
  ) => {
    setRange((last) => {
      const asked = last.destination;
      if (asked?.id !== id || asked.answer !== undefined) return last;
      const requested =
        last.sourceId === asked.sourceId
          ? Math.max(last.requested, through)
          : last.requested;
      if (answer === undefined && requested === last.requested) return last;
      return {
        ...last,
        requested,
        destination: answer === undefined ? asked : { ...asked, answer },
      };
    });
  };
  return {
    requestedOf: (sourceId: string) =>
      range.sourceId === sourceId ? range.requested : doneBatch,
    // Asks for the next ten entries after the `shown` ones.
    reveal: (sourceId: string, shown: number) => {
      setRange((last) => ({ ...last, sourceId, requested: shown + doneBatch }));
    },
    // The entry holding the keyboard in `sourceId`'s list, if any.
    heldIn: (sourceId: string) =>
      range.sourceId === sourceId ? range.held : undefined,
    // Notes that `held` holds the keyboard in `sourceId`'s list, or, given
    // undefined, that the keyboard left it.
    hold: (sourceId: string, held: HeldEntry | undefined) => {
      setRange((last) =>
        last.sourceId !== sourceId || sameEntry(last.held, held)
          ? last
          : { ...last, held },
      );
    },
    // Keeps at least the first `through` of `sourceId`'s entries, as when the
    // entry holding the keyboard stands later after a refresh.
    include: (sourceId: string, through: number) => {
      setRange((last) =>
        last.sourceId === sourceId && through > last.requested
          ? { ...last, requested: through }
          : last,
      );
    },
    // Asks for the latest ten entries again, superseding any destination
    // and discarding an older-source inclusion. Marks that collapse so a
    // selected record left outside those ten can stay in that read.
    collapse: (sourceId: string) => {
      setRange({ ...latestOf(sourceId), collapsed: true });
    },
    // Whether Show latest 10 collapsed `sourceId`'s page. A fresh window,
    // including a project return, answers no.
    collapsedToLatest: (sourceId: string) =>
      range.sourceId === sourceId && range.collapsed === true,
    // Carries one catalogued identity beyond the default recent window for
    // an explicit follow-up source reveal, until Show latest 10 or a reload.
    includeOlderStory: (sourceId: string, identity: string) => {
      setRange((last) =>
        last.sourceId === sourceId && last.includeIdentity === identity
          ? last
          : { ...last, sourceId, includeIdentity: identity },
      );
    },
    // The older identity this project's disposable range still includes.
    includedStory: (sourceId: string) =>
      range.sourceId === sourceId ? range.includeIdentity : undefined,
    // Asks the list for the entry of `record`'s session in its project;
    // answers the demand, by which its answer is found (`answerOf`).
    demand: (record: LaunchRecord): number => {
      return demandEntry(
        record.request.source,
        { session: sessionKey(record.session) },
        launchSubject(record.request).identity,
      );
    },
    // A semantic story reference asks for the same list's story entry.
    demandStory: (sourceId: string, identity: string): number =>
      demandEntry(sourceId, { story: identity }, identity),
    // While the destination `id` is still to be answered, the developer's
    // own move gives it up, keeping the entries already shown, and calls
    // `gaveUp`; the returned stop ends the wait first.
    givenUpOnOwnMove: (
      id: number,
      gaveUp: (event: Event) => void,
      except?: (event: Event) => boolean,
    ) =>
      untilOwnMove((event) => {
        setRange((last) =>
          last.destination?.id === id && last.destination.answer === undefined
            ? { ...last, destination: undefined }
            : last,
        );
        gaveUp(event);
      }, except),
    answerOf: (id: number): DestinationAnswer => {
      if (destination?.id !== id) return "superseded";
      if (destination.sourceId !== range.sourceId) return "absent";
      return destination.answer ?? "pending";
    },
    // The destination still to be answered for `sourceId`'s list.
    wanted: (sourceId: string) =>
      destination?.answer === undefined && destination?.sourceId === sourceId
        ? destination
        : undefined,
    settle,
    // Changes whenever a destination is demanded or answered.
    destination,
  };
}

export type RecentlyDoneRange = ReturnType<typeof useRecentlyDoneRange>;

export const RecentlyDoneRangeOnPage = createContext<
  RecentlyDoneRange | undefined
>(undefined);

// The page's range, which every Recently done is inside.
export function usePageRange(): RecentlyDoneRange {
  const range = useContext(RecentlyDoneRangeOnPage);
  if (range === undefined) {
    throw new Error("Recently done is shown outside the page's PageFrame.");
  }
  return range;
}

// The first `requested` of `entries`, and how many follow them.
export function shownPrefix<T>(entries: readonly T[], requested: number) {
  const shown = entries.slice(0, requested);
  return { shown, older: entries.length - shown.length };
}
