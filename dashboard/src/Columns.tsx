import { PortraitsVisible } from "./AgentPortrait.tsx";
import { SortableBacklog } from "./SortableBacklog.tsx";
import { useBacklogEdit } from "./BacklogEditor.tsx";
import { useLayoutEffect, type ReactNode } from "react";
import { type PublishedWork, type WorkEntry } from "./publishedWork.ts";
import {
  UnreadableProfiles,
  type OpenRoster,
} from "./AgentAssignmentFacts.tsx";
import type { UnreadableProfile } from "./agentAssignments.ts";
import { revealStory } from "./pageEntries.ts";
import { useStorySelection } from "./pageStorySelection.tsx";
import { useStoryInspection } from "./pageStoryInspection.tsx";
import { useStoryNavigation } from "./storyNavigation.tsx";
import { columnMark } from "./columnPaging.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { DoneOnCard } from "./columnSessions.ts";
import { StoryCard } from "./StoryCard.tsx";
import { entryCount, type ColumnSummary } from "./columnSummary.ts";

type ColumnView = {
  readonly column: ColumnSummary;
  readonly entries: readonly WorkEntry[];
};

// Published story counts feed both the headings and the paging controls.
export function columnsOf(work: PublishedWork) {
  const column = (name: string, entries: readonly WorkEntry[]): ColumnView => ({
    column: { name, entries: entries.length },
    entries,
  });
  return [
    {
      ...column("Backlog", work.backlog),
      prioritized: true,
      showsSliceProgress: false,
    },
    {
      ...column("Taken", work.taken),
      prioritized: false,
      showsSliceProgress: true,
      unreadableProfiles: work.unreadableProfiles,
    },
  ] as const;
}

function Column({
  work,
  column: { name, entries: count },
  entries,
  prioritized,
  showsSliceProgress,
  launches,
  doneOnCard,
  selectedIdentity,
  onSelect,
  inspected,
  onOpenRoster,
  unreadableProfiles,
}: ColumnView & {
  work: PublishedWork;
  prioritized: boolean;
  showsSliceProgress: boolean;
  launches: MachineSessions;
  doneOnCard: DoneOnCard;
  selectedIdentity: string | undefined;
  onSelect: (identity: string) => void;
  inspected: readonly string[];
  onOpenRoster: OpenRoster;
  unreadableProfiles?: readonly UnreadableProfile[] | undefined;
}) {
  const card = (entry: WorkEntry, index: number, handle?: ReactNode) => (
    <StoryCard
      work={work}
      entry={entry}
      handle={handle}
      priority={prioritized ? index + 1 : undefined}
      showsSliceProgress={showsSliceProgress}
      launches={launches}
      doneSessions={doneOnCard(entry.identity)}
      selected={selectedIdentity === entry.identity}
      onSelect={onSelect}
      inspected={inspected.includes(entry.identity)}
      onOpenRoster={onOpenRoster}
    />
  );
  const headingId = `column-${name.toLowerCase()}`;
  const edit = useBacklogEdit();
  return (
    <section
      className="column"
      data-edited={prioritized && edit?.edited ? "" : undefined}
      aria-labelledby={headingId}
      tabIndex={-1}
      {...columnMark}
    >
      <header className="column-header">
        <h2 id={headingId}>{name}</h2>
        <p className="column-count">{entryCount(count)}</p>
      </header>
      <UnreadableProfiles profiles={unreadableProfiles} />
      {count === 0 ? (
        <p className="quiet column-empty">No {name} entries are recorded.</p>
      ) : prioritized ? (
        <SortableBacklog
          card={card}
          starting={(identity) =>
            launches.storyStartupOf(work.source.id, identity) !== undefined
          }
        />
      ) : (
        <ol className="story-cards">
          {entries.map((entry, index) => (
            <li key={entry.identity}>{card(entry, index)}</li>
          ))}
        </ol>
      )}
    </section>
  );
}

// The projected columns keep published story membership/order separate from
// machine-local sessions. Cards retain work identity and storyCardFocus marks.
// Selection is the page's per-project owner (`./pageStorySelection.tsx`), and
// inspection its own page-level owner (`./pageStoryInspection.tsx`).
export function Columns({
  work,
  columns,
  showsPortraits,
  launches,
  doneOnCard,
  onOpenRoster,
}: {
  work: PublishedWork;
  columns: ReturnType<typeof columnsOf>;
  showsPortraits: (column: number) => boolean;
  launches: MachineSessions;
  // Each unfinished card's own Done sessions (`./columnSessions.ts`).
  doneOnCard: DoneOnCard;
  onOpenRoster: OpenRoster;
}) {
  const { selectedIdentity, toggle } = useStorySelection(work.source.id);
  const { inspected, open: inspect } = useStoryInspection(work.source.id);
  const { opening } = useStoryNavigation();
  useLayoutEffect(() => {
    if (opening?.project !== work.source.id) return;
    const stop = revealStory(opening.identity);
    if (stop === undefined) return;
    // Startup protection still owns whether inspection is available. Revealing
    // its card must not invoke its disabled inspection or any launch action.
    // Revealing opens the target's detail and leaves the selection alone.
    if (launches.storyStartupOf(work.source.id, opening.identity) === undefined)
      inspect(opening.identity);
    return stop;
  }, [opening, work.source.id, inspect]);
  return (
    <div className="columns">
      {columns.map((view, index) => (
        <PortraitsVisible key={view.column.name} value={showsPortraits(index)}>
          <Column
            {...view}
            work={work}
            launches={launches}
            doneOnCard={doneOnCard}
            selectedIdentity={selectedIdentity}
            onSelect={toggle}
            inspected={inspected}
            onOpenRoster={onOpenRoster}
          />
        </PortraitsVisible>
      ))}
    </div>
  );
}
