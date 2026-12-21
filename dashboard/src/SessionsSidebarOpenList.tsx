// Open Sessions list for the sidebar frame (`./SessionsSidebar.tsx`): alerts
// while open, empty reading, and each open row through the shared entry.
import { sessionKey } from "./sessionReference.ts";
import {
  openSessionsOf,
  type Alerts,
  type LaunchWithState,
} from "./agentLaunch.ts";
import { SessionList } from "./SessionLists.tsx";
import {
  SessionsSidebarSessionEntry,
  type OpenSessionsSidebarSessionEntry,
} from "./SessionsSidebarSessionEntry.tsx";

export function SessionsSidebarOpenList({
  records,
  doneKept,
  alerts,
  open,
  cloudOnly = false,
  onOpen,
}: {
  readonly records: readonly LaunchWithState[] | undefined;
  // How many Done sessions the machine keeps, in `records` or not.
  readonly doneKept: number;
  readonly alerts: Alerts | undefined;
  readonly open: boolean;
  readonly cloudOnly?: boolean;
  readonly onOpen: OpenSessionsSidebarSessionEntry;
}) {
  const sessions = openSessionsOf(records);
  const none = cloudOnly
    ? "No open cloud sessions."
    : records !== undefined && (records.length > 0 || doneKept > 0)
      ? "No sessions launched from this dashboard are open."
      : undefined;
  return (
    <div className="sessions-sidebar-sessions">
      {open && alerts?.available === false && (
        <p className="quiet">Alerts unavailable: {alerts.reason}</p>
      )}
      <SessionList
        sessions={sessions}
        {...(none === undefined ? {} : { none })}
      >
        {(listed) => (
          <ol>
            {listed.map((record) => (
              <SessionsSidebarSessionEntry
                key={sessionKey(record.session)}
                record={record}
                onOpen={onOpen}
              />
            ))}
          </ol>
        )}
      </SessionList>
    </div>
  );
}
