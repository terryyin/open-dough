// Optional Sessions sidebar sections below the open list: Recently done
// sessions and Running Cursor sessions. Each starts collapsed on load; the
// shared room owner (`./sessionsSidebarHeights.ts`) sizes every expanded list.
import {
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import type { NewestDoneSessions } from "./newestDoneSessions.ts";
import { RecentlyDoneSessions } from "./RecentlyDoneSessions.tsx";
import { ResizeDivider, type DividerRange } from "./ResizeDivider.tsx";
import {
  RunningCursorSessions,
  runningCursorSessionsLabel,
} from "./RunningCursorSessions.tsx";
import type { OpenSessionsSidebarSessionEntry } from "./SessionsSidebarSessionEntry.tsx";
import type { RecentlyDoneRowSelection } from "./recentlyDoneSelection.ts";
import type { PageSessionHistory } from "./sessionHistoryNeeds.ts";
import {
  useSessionsSidebarHeights,
  type SessionsSidebarSectionHeights,
} from "./sessionsSidebarHeights.ts";

function sectionDivider(
  label: string,
  className: string,
  range: DividerRange | undefined,
): ReactNode {
  return (
    <ResizeDivider
      orientation="horizontal"
      label={`${label} divider`}
      title={`Drag, or use Up and Down, to resize ${label}`}
      valueText={(size) => `${String(size)} pixels tall`}
      className={className}
      range={range}
    />
  );
}

export function optionalSectionsStyle(
  heights: SessionsSidebarSectionHeights,
): CSSProperties | undefined {
  const style = {
    ...(heights.recentlyDone.height === undefined
      ? {}
      : {
          "--recently-done-height": `${String(heights.recentlyDone.height)}px`,
        }),
    ...(heights.runningCursor.height === undefined
      ? {}
      : {
          "--running-cursor-height": `${String(heights.runningCursor.height)}px`,
        }),
  } as CSSProperties;
  return Object.keys(style).length === 0 ? undefined : style;
}

// Unkept: each page load starts both optional sections collapsed.
export function useOptionalSidebarSectionState(
  sidebar: RefObject<HTMLElement | null>,
  sidebarOpen: boolean,
  cloudOnly: boolean,
) {
  const [recentlyDoneOpen, setRecentlyDoneOpen] = useState(false);
  const [cursorExpanded, setCursorExpanded] = useState(false);
  const cursorOpen = !cloudOnly && cursorExpanded;
  const heights = useSessionsSidebarHeights(
    sidebar,
    {
      recentlyDone: sidebarOpen && recentlyDoneOpen,
      runningCursor: sidebarOpen && cursorOpen,
    },
    cloudOnly,
  );
  const className = [
    "sessions-sidebar",
    recentlyDoneOpen && "recently-done-open",
    cursorOpen && "running-cursor-open",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    className,
    style: optionalSectionsStyle(heights),
    recentlyDoneOpen,
    toggleRecentlyDone: () => {
      setRecentlyDoneOpen((current) => !current);
    },
    cursorOpen,
    toggleCursor: () => {
      setCursorExpanded((current) => !current);
    },
    heights,
  };
}

export function SessionsSidebarOptionalSections({
  sidebarOpen,
  records,
  cloudOnly,
  newestDone,
  history,
  onOpen,
  recentlyDone,
  recentlyDoneOpen,
  onToggleRecentlyDone,
  cursorOpen,
  onToggleCursor,
  heights,
}: {
  readonly sidebarOpen: boolean;
  readonly records: readonly LaunchWithState[] | undefined;
  readonly cloudOnly: boolean;
  readonly newestDone: NewestDoneSessions | undefined;
  readonly history: Pick<PageSessionHistory, "state">;
  readonly onOpen: OpenSessionsSidebarSessionEntry;
  readonly recentlyDone: RecentlyDoneRowSelection;
  readonly recentlyDoneOpen: boolean;
  readonly onToggleRecentlyDone: () => void;
  readonly cursorOpen: boolean;
  readonly onToggleCursor: () => void;
  readonly heights: SessionsSidebarSectionHeights;
}) {
  return (
    <>
      <RecentlyDoneSessions
        shown={sidebarOpen}
        open={recentlyDoneOpen}
        onToggle={onToggleRecentlyDone}
        cloudOnly={cloudOnly}
        newestDone={newestDone}
        history={history}
        onOpen={onOpen}
        selection={recentlyDone}
        divider={sectionDivider(
          "Recently done sessions",
          "recently-done-sessions-divider",
          heights.recentlyDone.range,
        )}
      />
      {!cloudOnly && (
        <RunningCursorSessions
          shown={sidebarOpen}
          open={cursorOpen}
          onToggle={onToggleCursor}
          records={records}
          onOpen={onOpen}
          divider={sectionDivider(
            runningCursorSessionsLabel(),
            "running-cursor-sessions-divider",
            heights.runningCursor.range,
          )}
        />
      )}
    </>
  );
}
