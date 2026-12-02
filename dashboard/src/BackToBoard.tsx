// Review's return to the current project's Board, leading the toolbar
// (./DashboardActions.tsx) for the ordinary and the retained follow-up
// review: an ordinary history entry (`showStories`, ./dashboardRoute.ts) to
// the Board, which keeps the page's story selection, with the keyboard moved
// to the toolbar's Review changes. It takes the toolbar's action form
// (./DashboardAction.tsx), so on a narrow page it is an icon with its name in
// the tooltip.

import { useCallback, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { DashboardActionButton } from "./DashboardAction.tsx";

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

export function BackToBoard({ onReturn }: { readonly onReturn: () => void }) {
  return (
    <DashboardActionButton
      name="Back to Board"
      icon={ArrowLeft}
      leading
      onClick={onReturn}
    />
  );
}
