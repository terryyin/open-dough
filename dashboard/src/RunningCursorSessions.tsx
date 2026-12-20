// Running Cursor sessions, a collapsible section of the Sessions sidebar
// below its session list (`./SessionsSidebar.tsx`, which keeps whether it is
// expanded), opened without opening a terminal. Expanded, the sidebar's divider
// that resizes it lies along its top, its content scrolls on its own, and it
// says whether the Cursor runner is running. Each row is one session that
// runner holds: the project, what was started, and one label from that
// client's current screen. Choosing a row opens that session's terminal. When
// the runner is not running, or cannot be reached, the list says so, shows no
// sessions, and offers nothing that starts an agent.
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  launchKindName,
  type LaunchRecord,
  type LaunchWithState,
} from "./agentLaunch.ts";
import { useSessionServices } from "./pageReads.tsx";
import {
  askGapMs,
  cursorRunnerSentence,
  type RunningCursorSessions,
} from "./cursorRunnerSessions.ts";
import { projectLabel, useProjects } from "./projectList.tsx";
import type { OpenSessionsSidebarSessionEntry } from "./SessionsSidebarSessionEntry.tsx";
import { hostName } from "./sessionCapabilities.ts";
import { sessionKey } from "./sessionReference.ts";

type Listed = RunningCursorSessions | "unanswered";

function runnerSentence(listed: Listed | undefined): string {
  if (listed === undefined) return cursorRunnerSentence("reading");
  if (listed === "unanswered") return cursorRunnerSentence("unreachable");
  return cursorRunnerSentence(listed.runner);
}

function openable(
  record: LaunchRecord,
  records: readonly LaunchWithState[] | undefined,
): LaunchWithState {
  return (
    records?.find(
      (known) => sessionKey(known.session) === sessionKey(record.session),
    ) ?? { ...record, sessionState: { kind: "unknown" } }
  );
}

export function runningCursorSessionsLabel(): string {
  return `Running ${hostName("cursor")} sessions`;
}

export function RunningCursorSessions({
  shown,
  open,
  onToggle,
  records,
  onOpen,
  divider,
}: {
  // Whether the Sessions sidebar itself is open. The list is read only then.
  readonly shown: boolean;
  // Whether the section is expanded; the list is read only then.
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly records: readonly LaunchWithState[] | undefined;
  readonly onOpen: OpenSessionsSidebarSessionEntry;
  // The divider between this section and the session list, while expanded.
  readonly divider: ReactNode;
}) {
  const sectionLabel = runningCursorSessionsLabel();
  const projects = useProjects();
  const { readRunningCursorSessions } = useSessionServices();
  const contentId = useId();
  const [listed, setListed] = useState<Listed | undefined>();
  // At most one owned read while the sidebar and section are open. Schedule
  // the next only after the prior settles (askGapMs gap); collapse, sidebar
  // close, or unmount ends owned demand; a hidden document pauses further
  // asks until it is seen again.
  useEffect(() => {
    if (!shown || !open) return;
    let current = true;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    let owned: Promise<void> | undefined;
    const pageHidden = () => document.visibilityState === "hidden";
    const clearWaiting = () => {
      if (waiting === undefined) return;
      clearTimeout(waiting);
      waiting = undefined;
    };
    const scheduleNext = () => {
      clearWaiting();
      if (!current || pageHidden()) return;
      waiting = setTimeout(() => {
        waiting = undefined;
        demand();
      }, askGapMs);
    };
    const demand = () => {
      if (!current || owned !== undefined || pageHidden()) return;
      owned = readRunningCursorSessions()
        .then((answer) => {
          if (current) setListed(answer ?? "unanswered");
        })
        .finally(() => {
          owned = undefined;
          if (current) scheduleNext();
        });
    };
    const onVisibility = () => {
      if (pageHidden()) {
        clearWaiting();
        return;
      }
      if (owned === undefined) demand();
    };
    document.addEventListener("visibilitychange", onVisibility);
    demand();
    return () => {
      current = false;
      clearWaiting();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [shown, open, readRunningCursorSessions]);
  const sessions =
    listed !== undefined &&
    listed !== "unanswered" &&
    listed.runner === "running"
      ? listed.sessions
      : [];
  return (
    <section className="running-cursor-sessions" aria-label={sectionLabel}>
      {open && divider}
      <button
        type="button"
        className="sessions-sidebar-section-header running-cursor-toggle"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => {
          setListed(undefined);
          onToggle();
        }}
      >
        {sectionLabel}
      </button>
      {open && (
        <div id={contentId} className="running-cursor-body">
          <p className="quiet">{runnerSentence(listed)}</p>
          {sessions.length > 0 && (
            <ul>
              {sessions.map((held) => {
                const project = projectLabel(
                  projects,
                  held.record.request.source,
                );
                const started = launchKindName(held.record.request.workflow);
                return (
                  <li key={sessionKey(held.record.session)}>
                    <button
                      type="button"
                      className="running-cursor-session"
                      onClick={(event) => {
                        onOpen({
                          record: openable(held.record, records),
                          control: event.currentTarget,
                        });
                      }}
                    >
                      <span>{project}</span>
                      <span>{started}</span>
                      <span>{held.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
