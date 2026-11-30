// A mounted story card on a page whose selection and inspection owners hold
// its story selected, as the Board's cards and the Dashboard actions read
// them (../../src/pageStorySelection.tsx, ../../src/pageStoryInspection.tsx).
import {
  createElement,
  useLayoutEffect,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  StoryInspectionProvider,
  useStoryInspection,
} from "../../src/pageStoryInspection.tsx";
import {
  StorySelectionProvider,
  usePageStorySelection,
  useStorySelection,
} from "../../src/pageStorySelection.tsx";
import type { PublishedWork, WorkEntry } from "../../src/publishedWork.ts";
import { StoryCard } from "../../src/StoryCard.tsx";

const nothing = () => undefined;

// A story's card reading and toggling the page's selection and inspection, as
// the Board's cards do.
export function CardSituation({
  project,
  work,
  entry,
  launches,
  taken,
}: {
  project: string;
  work: PublishedWork;
  entry: WorkEntry;
  launches: ComponentProps<typeof StoryCard>["launches"];
  taken: boolean;
}) {
  const { selectedIdentity, toggle } = useStorySelection(project);
  const { inspected } = useStoryInspection(project);
  return createElement(StoryCard, {
    work,
    entry,
    priority: undefined,
    showsSliceProgress: taken,
    launches,
    doneSessions: [],
    selected: selectedIdentity === entry.identity,
    onSelect: toggle,
    inspected: inspected.includes(entry.identity),
    onOpenRoster: nothing,
  });
}

// The page's selection and inspection owners, with `identity` selected, as
// when its story is selected on the Board.
export function SelectedOnPage({
  project,
  identity,
  children,
}: {
  project: string;
  identity: string;
  children: ReactNode;
}) {
  const selection = usePageStorySelection();
  const { select } = selection.api;
  useLayoutEffect(() => {
    select({ project, identity });
  }, [select, project, identity]);
  return createElement(StorySelectionProvider, {
    selection,
    children: createElement(StoryInspectionProvider, null, children),
  });
}
