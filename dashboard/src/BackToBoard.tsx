// Review's return to the current project's Board, in the review header
// (./IntentHeader.tsx). The page supplies the return once for the ordinary
// and the retained follow-up review (./boardOrIntent.tsx): an ordinary history
// entry (`showStories`, ./dashboardRoute.ts) to the Board, which keeps the
// page's story selection, with the keyboard moved to the toolbar's Review
// changes (./DashboardActions.tsx). Without a page, as in a review mounted on
// its own, the header offers no return. On a narrow page it is an icon with
// its name in the tooltip, as the toolbar's actions are.

import { createContext, useCallback, useContext, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { FrameTooltip, Icon } from "./Icon.tsx";
import "./back-to-board.css";

export const BackToBoardOnPage = createContext<(() => void) | undefined>(
  undefined,
);

// The page's return and its request for the keyboard on Review changes,
// which shows once published work is read. The request stands while that
// read is in flight and until Review changes reports it has the keyboard.
// A read settled without published work, as a failed or withheld read
// awaiting recovery, ends it and raises none, so a later recovery leaves the
// keyboard where it is. Leaving the Board first withdraws it too.
export function useBackToBoard(
  showsBoard: boolean,
  settledWithoutWork: boolean,
  showBoard: () => void,
) {
  const [returning, setReturning] = useState(false);
  if (returning && (!showsBoard || settledWithoutWork)) setReturning(false);
  const reviewChangesFocused = useCallback(() => {
    setReturning(false);
  }, []);
  return {
    returnToBoard: () => {
      showBoard();
      if (!settledWithoutWork) setReturning(true);
    },
    reviewChangesTakesFocus: returning,
    reviewChangesFocused,
  };
}

export function BackToBoard() {
  const onReturn = useContext(BackToBoardOnPage);
  if (onReturn === undefined) return null;
  return (
    <span className="tooltip-control tooltip-end review-return">
      <button
        type="button"
        className="frame-button"
        aria-label="Back to Board"
        onClick={onReturn}
      >
        <Icon icon={ArrowLeft} />
        <span className="review-return-label">Back to Board</span>
      </button>
      <FrameTooltip>Back to Board</FrameTooltip>
    </span>
  );
}
