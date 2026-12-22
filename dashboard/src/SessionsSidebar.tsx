// Sessions lists machine records across projects. Cloud only narrows the
// sidebar lists and their figures while the banner badge reads the machine.
// Command+B toggles the sidebar, returning focus when it closes around the
// focused control. Browser open preference survives reloads.
// Each expanded list scrolls in its own share of the sidebar's room.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  openSessionsOf,
  type Alerts,
  type LaunchWithState,
} from "./agentLaunch.ts";
import { IconButton } from "./Icon.tsx";
import { ProductMark } from "./ProductMark.tsx";
import type { DashboardConnection } from "./dashboardConnection.ts";
import type { OpenSessionsSidebarSessionEntry } from "./SessionsSidebarSessionEntry.tsx";
import type { ReadSessions } from "./readSessions.ts";
import type { RecentlyDoneRowSelection } from "./recentlyDoneSelection.ts";
import {
  SessionsSidebarOptionalSections,
  useOptionalSidebarSectionState,
} from "./SessionsSidebarOptionalSections.tsx";
import { SessionsSidebarOpenList } from "./SessionsSidebarOpenList.tsx";
import { SessionsSidebarHeader } from "./SessionsSidebarHeader.tsx";
import { isCloudSession } from "./hostSession.ts";
import { keep, readKept } from "./keptPreference.ts";
import { useCommandShortcut } from "./pageShortcuts.ts";
import {
  bannerSessionsButton,
  shownSessionsButton,
  sessionsSidebarId,
} from "./sessionsSidebarElements.ts";
import {
  attentionCount,
  attentionSummary,
  workingCount,
  workingSummary,
} from "./sessionCounts.ts";
import {
  DrawerBackdrop,
  liesOverPage,
  useDrawerKeys,
} from "./SidebarDrawer.tsx";
import "./agent-launch.css";
import "./sessions-sidebar.css";
import "./sessions-toggle.css";

const sessionsSidebarOpenKey = "open-dough.sessionsSidebar.open";

// Unkept, the sidebar starts closed.
const readSessionsSidebarOpen = () =>
  readKept(sessionsSidebarOpenKey, "open-dough.sessionSidebar.open") === "true";

const keepSessionsSidebarOpen = (open: boolean) => {
  keep(sessionsSidebarOpenKey, String(open));
};

const toggleShortcut = { key: "b" } as const;

// Whether the sidebar is open, and the machine's sessions it lists: held by
// the page frame (`./PageFrame.tsx`) and reached by the Sessions button.
export type SessionsSidebarState = {
  readonly open: boolean;
  readonly toggle: () => void;
  // Closes the sidebar while it lies over the page, as on a narrow window,
  // answering the Sessions button, which then holds the keyboard; beside the
  // page it stays open, and answers nothing.
  readonly closeOverPage: () => HTMLElement | undefined;
  // The machine's sessions; undefined until first read.
  readonly records: readonly LaunchWithState[] | undefined;
  // Whether the server can raise its macOS alerts; undefined until first read.
  readonly alerts: Alerts | undefined;
};

export const SessionsSidebarOnPage = createContext<
  SessionsSidebarState | undefined
>(undefined);

function useSessionsSidebarContext(): SessionsSidebarState {
  const sidebar = useContext(SessionsSidebarOnPage);
  if (sidebar === undefined) {
    throw new Error("The Sessions button is outside the page's PageFrame.");
  }
  return sidebar;
}

// The page frame's sidebar state: open as this browser last left it, toggled
// by the Sessions button and by Command+B.
export function useSessionsSidebar(
  records: SessionsSidebarState["records"],
  alerts: SessionsSidebarState["alerts"],
): SessionsSidebarState {
  const [open, setOpen] = useState(readSessionsSidebarOpen);
  const isOpen = useRef(open);
  useEffect(() => {
    isOpen.current = open;
    keepSessionsSidebarOpen(open);
  }, [open]);
  const toggle = useCallback(() => {
    const sidebar = document.getElementById(sessionsSidebarId);
    if (isOpen.current && sidebar?.contains(document.activeElement)) {
      shownSessionsButton()?.focus();
    }
    isOpen.current = !isOpen.current;
    setOpen(isOpen.current);
  }, []);
  const closeOverPage = () => {
    const sidebar = document.getElementById(sessionsSidebarId);
    if (!isOpen.current || !liesOverPage(sidebar)) return undefined;
    toggle();
    return bannerSessionsButton() ?? undefined;
  };
  useDrawerKeys({ open, sidebarId: sessionsSidebarId, close: toggle });
  useCommandShortcut(toggleShortcut, toggle);
  return { open, toggle, closeOverPage, records, alerts };
}

export function SessionsButton({
  connection,
}: {
  readonly connection?: DashboardConnection | undefined;
}) {
  const { open, toggle, records } = useSessionsSidebarContext();
  const sessions = openSessionsOf(records) ?? [];
  // Working count only while closed; attention keeps showing either way.
  const working = open ? 0 : workingCount(sessions);
  const attention = attentionCount(sessions);
  // Product mark visual; tooltip, ⌘B, expanded state, count badge, and
  // open background stay the frame Sessions contract via IconButton.
  return (
    <IconButton
      label="Sessions"
      shortcut="⌘B"
      visual={<ProductMark decorative connection={connection} />}
      align="start"
      className="sessions-toggle"
      groupClassName="sessions-toggle-group"
      aria-expanded={open}
      aria-controls={sessionsSidebarId}
      onClick={toggle}
    >
      {(working > 0 || attention > 0) && (
        <span className="control-counts">
          {working > 0 && (
            <span
              role="img"
              className="control-count control-count-ready"
              aria-label={workingSummary(sessions)}
            >
              {working}
            </span>
          )}
          {attention > 0 && (
            <span
              role="img"
              className="control-count control-count-problem"
              aria-label={attentionSummary(sessions)}
            >
              {attention}
            </span>
          )}
        </span>
      )}
    </IconButton>
  );
}

export function SessionsSidebar({
  open,
  toggle,
  records,
  alerts,
  ...rows
}: Pick<SessionsSidebarState, "open" | "toggle" | "records" | "alerts"> &
  Pick<ReadSessions, "newestDone" | "history"> & {
    readonly onOpen: OpenSessionsSidebarSessionEntry;
    readonly recentlyDone: RecentlyDoneRowSelection;
  }) {
  const [cloudOnly, setCloudOnly] = useState(false);
  const visibleRecords = cloudOnly
    ? records?.filter(({ session }) => isCloudSession(session))
    : records;
  const aside = useRef<HTMLElement>(null);
  const optional = useOptionalSidebarSectionState(aside, open, cloudOnly);
  return (
    <>
      <DrawerBackdrop
        open={open}
        sidebarId={sessionsSidebarId}
        onDismiss={toggle}
      />
      <aside
        ref={aside}
        id={sessionsSidebarId}
        className={optional.className}
        style={optional.style}
        aria-label="Sessions sidebar"
        hidden={!open}
      >
        <SessionsSidebarHeader
          open={open}
          records={visibleRecords}
          cloudOnly={cloudOnly}
          onCloudOnly={setCloudOnly}
        />
        <SessionsSidebarOpenList
          records={visibleRecords}
          doneKept={rows.newestDone?.kept ?? 0}
          alerts={alerts}
          open={open}
          cloudOnly={cloudOnly}
          onOpen={rows.onOpen}
        />
        <SessionsSidebarOptionalSections
          sidebarOpen={open}
          records={visibleRecords}
          cloudOnly={cloudOnly}
          {...rows}
          recentlyDoneOpen={optional.recentlyDoneOpen}
          onToggleRecentlyDone={optional.toggleRecentlyDone}
          cursorOpen={optional.cursorOpen}
          onToggleCursor={optional.toggleCursor}
          heights={optional.heights}
        />
      </aside>
    </>
  );
}
