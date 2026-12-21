// Recently done sessions, a collapsible section of the Sessions sidebar
// (`./SessionsSidebar.tsx`, which keeps whether it is expanded) below the
// open session list. Expanded, the sidebar's divider that resizes it lies
// along its top, its content scrolls on its own, and it lists the newest Done
// records across configured projects (`./newestDoneSessions.ts`), initially the
// newest 20. Scrolling this list alone reveals older batches of up to 20
// (`./recentlyDoneSessionsRange.ts`) without reading Board done-story details.
// Each row reuses the open list's entry for current-session mark and details,
// showing completion age instead of launch age; activating the row selects it
// (`./recentlyDoneSelection.ts`) and its Open control alone opens its session.
// Loading and empty states stay distinct. Reload starts collapsed with the
// initial range; the preferred height alone is a disposable browser preference.
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type UIEvent,
} from "react";
import { isCloudSession } from "./hostSession.ts";
import type { NewestDoneSessions } from "./newestDoneSessions.ts";
import {
  useHistoryNeed,
  type PageSessionHistory,
} from "./sessionHistoryNeeds.ts";
import { sessionKey } from "./sessionReference.ts";
import { readingSessions } from "./readingSessions.ts";
import { SessionList } from "./SessionLists.tsx";
import {
  SessionsSidebarSessionEntry,
  type OpenSessionsSidebarSessionEntry,
} from "./SessionsSidebarSessionEntry.tsx";
import type { RecentlyDoneRowSelection } from "./recentlyDoneSelection.ts";
import { useRecentlyDoneSessionsRange } from "./recentlyDoneSessionsRange.ts";
import { useShownDoneLinks } from "./recentlyDoneShownLinks.ts";

const nearEndPx = 8;

function cloudSessionsIn(newest: NewestDoneSessions | undefined) {
  if (newest === undefined) return undefined;
  const sessions = newest.sessions.filter(({ session }) =>
    isCloudSession(session),
  );
  const local = newest.sessions.length - sessions.length;
  // Every skipped local row takes a place in the machine's ordered read.
  // The range can request more raw history until it fills with matching rows.
  return {
    sessions,
    kept: newest.kept - local,
    unlisted: newest.unlisted + local,
  };
}

export function RecentlyDoneSessions({
  shown,
  open,
  onToggle,
  cloudOnly,
  newestDone,
  history,
  onOpen,
  selection,
  divider,
}: {
  readonly shown: boolean;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly cloudOnly: boolean;
  readonly newestDone: NewestDoneSessions | undefined;
  readonly history: Pick<PageSessionHistory, "state">;
  readonly onOpen: OpenSessionsSidebarSessionEntry;
  readonly selection: RecentlyDoneRowSelection;
  readonly divider: ReactNode;
}) {
  const contentId = useId();
  const {
    rows: sessions,
    reading,
    needed,
    revealOlder,
  } = useRecentlyDoneSessionsRange(
    cloudOnly ? cloudSessionsIn(newestDone) : newestDone,
  );
  useHistoryNeed(history, [], shown && open ? needed : 0);
  const links = useShownDoneLinks(shown && open ? sessions : undefined);
  const body = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const header = useRef<HTMLButtonElement>(null);
  // Place of the focused entry among shown rows, for a refresh that removes it.
  const focusedPlace = useRef(-1);
  const focusedControl = useRef<Element | null>(null);

  // One batch per reach of the end: after revealing, wait until the developer
  // leaves the end threshold before arming another reveal.
  const armed = useRef(true);

  const nearEnd = (element: HTMLElement) =>
    element.scrollTop + element.clientHeight >=
    element.scrollHeight - nearEndPx;

  const revealIfNearEnd = (element: HTMLElement) => {
    if (sessions === undefined || sessions.length === 0) return;
    if (!nearEnd(element)) {
      armed.current = true;
      return;
    }
    if (!armed.current) return;
    armed.current = false;
    revealOlder();
  };

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    revealIfNearEnd(event.currentTarget);
  };

  // When the shown entries fit the body with no overflow, the end is already
  // reached; reveal further batches until the list overflows or history ends.
  useEffect(() => {
    const element = body.current;
    if (!open || element === null || sessions === undefined) return;
    if (element.scrollHeight <= element.clientHeight + nearEndPx) {
      armed.current = true;
      revealIfNearEnd(element);
    }
  });

  useLayoutEffect(() => {
    const control = focusedControl.current;
    if (control === null || control.isConnected) return;
    if (
      document.activeElement !== null &&
      document.activeElement !== document.body
    ) {
      return;
    }
    const entries = [...(list.current?.children ?? [])];
    const nearby = entries[
      Math.min(
        Math.max(focusedPlace.current, 0),
        Math.max(entries.length - 1, 0),
      )
    ]?.querySelector<HTMLElement>("button.sessions-sidebar-session-entry-open");
    if (nearby !== null && nearby !== undefined) {
      nearby.focus();
      return;
    }
    focusedControl.current = null;
    focusedPlace.current = -1;
    header.current?.focus();
  });

  return (
    <section
      className="recently-done-sessions"
      aria-label="Recently done sessions"
    >
      {open && divider}
      <button
        ref={header}
        type="button"
        className="sessions-sidebar-section-header recently-done-toggle"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={onToggle}
      >
        Recently done sessions
      </button>
      {open && (
        <div
          ref={body}
          id={contentId}
          className="recently-done-sessions-body"
          onScroll={onScroll}
        >
          <SessionList
            sessions={sessions}
            none={
              cloudOnly
                ? "No cloud sessions marked done are listed."
                : "No sessions marked done are listed."
            }
          >
            {(listed) => (
              <ol
                ref={list}
                onFocus={(event) => {
                  focusedControl.current = event.target;
                  const items = [...(list.current?.children ?? [])];
                  focusedPlace.current = items.findIndex((item) =>
                    item.contains(event.target),
                  );
                }}
              >
                {listed.map((record) => (
                  <SessionsSidebarSessionEntry
                    key={sessionKey(record.session)}
                    record={record}
                    onOpen={onOpen}
                    selection={selection}
                    completedStory={links.get(sessionKey(record.session))}
                    reviewObserved={shown}
                  />
                ))}
              </ol>
            )}
          </SessionList>
          {reading && sessions !== undefined && (
            <p className="quiet">{readingSessions}</p>
          )}
        </div>
      )}
    </section>
  );
}
