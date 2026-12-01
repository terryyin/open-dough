// A card asks Intent to open one story's comparison at a file, scoped to the
// whole story or to one of its sessions.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  StorySelectionOnPage,
  useSelectedStory,
  type SelectedStory,
} from "./pageStorySelection.tsx";

// The story and, from a session's card, the chosen sessions' scope keys.
type OpeningRequest = SelectedStory & {
  readonly sessions?: readonly string[] | undefined;
};
type Opening = OpeningRequest & {
  readonly sequence: number;
};
const OpeningControl = createContext<
  | {
      readonly open: (request: OpeningRequest) => void;
      // The selected story's whole-story review, or Project Intent when
      // nothing is selected.
      readonly openCurrentScope: () => void;
      readonly opening: Opening | undefined;
      readonly finish: (opening: Opening) => void;
    }
  | undefined
>(undefined);

// Open the review of the current scope. A selected story opens that story's
// whole-story review, with no session. No selection shows Project Intent
// through the route's showIntent.
function openReviewOfCurrentScope(
  selected: SelectedStory | undefined,
  open: (request: OpeningRequest) => void,
  showIntent: (() => void) | undefined,
) {
  if (selected === undefined) showIntent?.();
  else open({ project: selected.project, identity: selected.identity });
}

export function StoryReviewOpeningProvider({
  showIntent,
  intentProject,
  children,
}: {
  readonly showIntent?: (() => void) | undefined;
  readonly intentProject: string | undefined;
  readonly children: ReactNode;
}) {
  const selection = useContext(StorySelectionOnPage);
  const selected = useSelectedStory();
  const next = useRef(0);
  const [opening, setOpening] = useState<Opening>();
  const finish = useCallback((finished: Opening) => {
    setOpening((current) =>
      current?.sequence === finished.sequence ? undefined : current,
    );
  }, []);
  const matched =
    opening !== undefined &&
    opening.project === intentProject &&
    opening.project === selected?.project &&
    opening.identity === selected.identity;
  useEffect(() => {
    if (opening !== undefined && !matched) finish(opening);
  }, [opening, matched, finish]);
  const open = (request: OpeningRequest) => {
    selection?.select({
      project: request.project,
      identity: request.identity,
    });
    setOpening({ ...request, sequence: ++next.current });
    showIntent?.();
  };
  return (
    <OpeningControl
      value={{
        open,
        openCurrentScope: () => {
          openReviewOfCurrentScope(selected, open, showIntent);
        },
        opening: matched ? opening : undefined,
        finish,
      }}
    >
      {children}
    </OpeningControl>
  );
}

export function useOpenStoryChanges() {
  return useContext(OpeningControl)?.open;
}

export function useOpenCurrentScopeReview() {
  return useContext(OpeningControl)?.openCurrentScope;
}

export function useStoryReviewOpening(project: string | undefined) {
  const control = useContext(OpeningControl);
  const opening = control?.opening;
  return opening?.project === project ? opening : undefined;
}

export function useFinishStoryReviewOpening() {
  return useContext(OpeningControl)?.finish;
}
