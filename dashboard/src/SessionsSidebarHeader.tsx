import { openSessionsOf, type LaunchWithState } from "./agentLaunch.ts";
import { useHostStatus } from "./hostStatusReads.ts";
import { SessionsSidebarStatus } from "./SessionsSidebarStatus.tsx";

export function SessionsSidebarHeader({
  open,
  records,
  cloudOnly,
  onCloudOnly,
}: {
  readonly open: boolean;
  readonly records: readonly LaunchWithState[] | undefined;
  readonly cloudOnly: boolean;
  readonly onCloudOnly: (checked: boolean) => void;
}) {
  const host = useHostStatus(open);
  return (
    <header className="sessions-sidebar-header">
      <div className="sessions-sidebar-title-row">
        <h2 id="sessions-sidebar-heading">Sessions</h2>
        <SessionsSidebarStatus sessions={openSessionsOf(records)} host={host} />
      </div>
      <label className="sessions-sidebar-cloud-filter">
        <input
          type="checkbox"
          checked={cloudOnly}
          onChange={(event) => {
            onCloudOnly(event.currentTarget.checked);
          }}
        />
        Cloud only
      </label>
    </header>
  );
}
