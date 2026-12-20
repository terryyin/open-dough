// Recently done lists the published catalog in completion order. It reads
// details only for shown stories and keeps the prior catalog during refresh.
// Local closed sessions nest inside their stories.

import { useLayoutEffect } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import type { ColumnSummary } from "./columnSummary.ts";
import { useDoneDetails } from "./doneDetails.ts";
import { recentDoneRecords } from "./doneStories.ts";
import type { CreationView } from "./launchCreation.ts";
import type { PublishedWork } from "./publishedWork.ts";
import {
  usePublishedSessionsNeed,
  usePublishedSessionsOf,
} from "./publishedSessionsOnPage.tsx";
import type { UnavailableGap } from "./readWaitBound.ts";
import { holdsEntry, newestFirst } from "./recentlyDoneListing.ts";
import { useDestinationAnswer } from "./recentlyDoneDestination.ts";
import {
  shownPrefix,
  usePageRange,
  type HeldEntry,
} from "./recentlyDoneRange.ts";
import {
  useStoryHistoryNeed,
  type PageSessionHistory,
} from "./sessionHistoryNeeds.ts";

export type { Listed } from "./recentlyDoneListing.ts";

export const recentlyDoneName = "Recently done";

export function recentlyDoneProblems(
  done: PublishedWork["done"],
  publishedGap: UnavailableGap | undefined,
) {
  return [
    ...(done?.status === "unavailable" ? [done.problem] : []),
    ...(publishedGap === undefined ? [] : [publishedGap.problem]),
  ];
}

// Done stories and the selected project's closed sessions use one list for
// rendering and counts, of which the requested first entries show.
// Unresolved creations remain recovery evidence only.
export function useRecentlyDone({
  sourceId,
  work,
  creations,
  records,
  history,
  noneKept,
  sessionsSettled,
  // A selected Done story this list must still place, even outside the
  // Board's default recent window (retained ad hoc association). An
  // explicit follow-up source reveal may add another via the page range.
  includeIdentity,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork;
  readonly creations: readonly CreationView[];
  readonly records: readonly LaunchWithState[] | undefined;
  // The page's Done history, to which this list states what it shows.
  readonly history: PageSessionHistory;
  readonly noneKept: boolean;
  // Whether a read of the machine's sessions asked after the latest change
  // of the project list has ended, answered or not.
  readonly sessionsSettled: boolean;
  readonly includeIdentity?: string | undefined;
}) {
  const range = usePageRange();
  // While a newer revision reads its catalog, the snapshot carries the
  // last one (`./carriedFacts.ts`).
  const { done } = work;
  // Records are read at the revision whose catalog lists them.
  const revision =
    done?.status === "catalogued" ? done.revision : work.revision;
  const now = new Date();
  const recent = recentDoneRecords(done, now);
  const extras = [
    ...new Set(
      [includeIdentity, range.includedStory(sourceId)].filter(
        (identity): identity is string => identity !== undefined,
      ),
    ),
  ];
  const included =
    extras.length === 0 || done?.status !== "catalogued"
      ? recent
      : [
          ...recent,
          ...done.records.filter(
            (record) =>
              extras.includes(record.identity) &&
              !recent.some((each) => each.identity === record.identity),
          ),
        ];
  const published = usePublishedSessionsOf(sourceId);
  const awaitsHistory = (identity: string) =>
    history.ofStory(sourceId, identity) === "reading";
  const listed = newestFirst(
    included,
    records ?? [],
    sourceId,
    published.sessions,
    (identity) => awaitsHistory(identity) || published.reading(identity),
  );
  // The selected entry from the listed records, before paging. A story the
  // list does not hold supplies none.
  const selected = listed.find(
    (each) => each.record.identity === includeIdentity,
  );
  // The entry holding the keyboard stays shown wherever it now stands.
  const held = range.heldIn(sourceId);
  const heldAt =
    held === undefined
      ? -1
      : listed.findIndex((each) => holdsEntry(each, held));
  const asked = range.requestedOf(sourceId);
  const requested = Math.max(asked, heldAt + 1);
  useLayoutEffect(() => {
    if (requested > asked) range.include(sourceId, requested);
  });
  const { shown, older } = shownPrefix(listed, requested);
  const unreadable = done?.status === "catalogued" ? done.unreadable : [];
  const shownRecords = shown.map(({ record }) => record);
  // Shown records, and, after Show latest 10, the selected record that
  // collapse left outside those ten, read once at this catalog revision. A
  // project-return window does not add it. A pending destination extends
  // the shown prefix before it is asked. A body already cached is not asked
  // again. Unreadable catalog files are read for the problem their text says,
  // once the sessions have placed the stories.
  const pending = range.wanted(sourceId);
  const pendingAt =
    pending === undefined
      ? -1
      : listed.findIndex((each) => holdsEntry(each, pending.entry));
  const needed = [
    ...shownRecords.map(({ identity }) => identity),
    selected?.record.identity,
    pending?.story,
  ].filter((identity) => identity !== undefined);
  useStoryHistoryNeed(history, sourceId, needed);
  usePublishedSessionsNeed(sourceId, needed);
  const destinationInside =
    pending === undefined || (pendingAt >= 0 && pendingAt < requested);
  const selectedOffPage =
    range.collapsedToLatest(sourceId) &&
    destinationInside &&
    selected !== undefined &&
    shownRecords.every((record) => record.identity !== selected.record.identity)
      ? selected.record
      : undefined;
  const details = useDoneDetails(
    work.source,
    revision,
    [...shownRecords, ...unreadable],
    sessionsSettled,
    selectedOffPage,
  );
  useDestinationAnswer({
    range,
    sourceId,
    records,
    sessionsSettled,
    done,
    listed,
    // With no answer from the machine at all, a story stands without them.
    settled: ({ record, awaitsSessions }) =>
      (records === undefined || !awaitsSessions) &&
      details.detailOf(record).status !== "reading",
    awaits: awaitsHistory,
  });
  const refused = shown.some(
    ({ record }) => details.detailOf(record).status === "unreadable",
  );
  const column: ColumnSummary = {
    name: recentlyDoneName,
    entries:
      records === undefined ||
      done?.status !== "catalogued" ||
      unreadable.length > 0 ||
      refused
        ? undefined
        : listed.length,
  };
  return {
    creations: creations.filter((record) => record.request.source === sourceId),
    // None known while a shown story's are still being read is not none.
    records:
      records?.length === 0 && shown.some((each) => each.awaitsSessions)
        ? undefined
        : records,
    none: noneKept
      ? "No sessions launched from this dashboard are kept."
      : "No sessions are listed in Recently done.",
    problems: recentlyDoneProblems(done, published.gap),
    unreadable: unreadable.map((record) => ({
      file: record.fileName,
      detail: details.detailOf(record),
    })),
    shown,
    selected,
    older,
    details,
    // The revision the shown done records are read at.
    revision,
    column,
    held,
    // Notes the entry the keyboard went to in this list, or that it left.
    hold: (entry: HeldEntry | undefined) => {
      range.hold(sourceId, entry);
    },
    reveal: () => {
      range.reveal(sourceId, shown.length);
    },
    collapse: () => {
      range.collapse(sourceId);
    },
  };
}

export type RecentlyDoneView = ReturnType<typeof useRecentlyDone>;
