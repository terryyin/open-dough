// The Board's one session placement, from saved Done and the current
// published membership. Native activity and local launch evidence never
// choose a story's column. An unfinished Backlog or Taken card holds its
// story's open sessions and its own Done sessions (keyed by identity); the
// remaining sessions can appear on their published Done cards.
import {
  isOpen,
  projectSessionsOf,
  storyOf,
  storySessionsOf,
  type LaunchWithState,
} from "./agentLaunch.ts";
import type { StoryHistory } from "./sessionHistoryNeeds.ts";

// An unfinished card's own Done sessions, oldest first, by its identity;
// undefined while its story's history is being read.
export type DoneOnCard = (
  identity: string,
) => readonly LaunchWithState[] | undefined;

export function columnSessionsOf(
  sourceId: string,
  records: readonly LaunchWithState[] | undefined,
  unfinishedIdentities: readonly string[],
  {
    historyOf,
    doneCounts,
  }: {
    readonly historyOf: (identity: string) => StoryHistory;
    // How many Done sessions each project keeps, in `records` or not.
    readonly doneCounts: Readonly<Record<string, number>>;
  },
) {
  const project = projectSessionsOf(records, sourceId)?.filter(
    ({ request }) => storyOf(request) !== undefined,
  );
  const onCards = new Map(
    unfinishedIdentities.map((identity) => [
      identity,
      storySessionsOf(records, sourceId, identity),
    ]),
  );
  const held = new Set([...onCards.values()].flat());
  const doneOnCard: DoneOnCard = (identity) =>
    historyOf(identity) === "reading"
      ? undefined
      : (onCards.get(identity) ?? []).filter((record) => !isOpen(record));
  return {
    forDoneCards: project?.filter((record) => !held.has(record)),
    doneOnCard,
    noneKept: project?.length === 0 && (doneCounts[sourceId] ?? 0) === 0,
  };
}
