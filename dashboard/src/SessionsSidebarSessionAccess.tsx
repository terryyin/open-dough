// The control at a Sessions sidebar entry's end that opens its session
// (`./SessionsSidebarSessionEntry.tsx`): its terminal or final report in the
// Side panel, or a link to the session its host shows on the web.
import type { LaunchWithState } from "./agentLaunch.ts";
import { FrameTooltip, Icon, IconButton } from "./Icon.tsx";
import { sessionAccessControl, WebAccessLink } from "./LaunchSession.tsx";
import type { SessionOperation } from "./pageSessions.ts";
import type { SessionAccess } from "./sessionAccess.ts";

const look = "sessions-sidebar-session-entry-access";

export function SessionsSidebarSessionAccess({
  record,
  access,
  titleId,
  onOpen,
}: {
  readonly record: LaunchWithState;
  readonly access: SessionAccess;
  // The entry's title, which describes the control.
  readonly titleId: string;
  readonly onOpen: SessionOperation<void, LaunchWithState>;
}) {
  const { label, icon } = sessionAccessControl(record, access);
  if (access.kind === "web")
    return (
      <span className={`tooltip-control tooltip-end ${look}-group`}>
        <WebAccessLink
          url={access.url}
          className={`icon-button ${look}`}
          aria-label={label}
          aria-describedby={titleId}
        >
          <Icon icon={icon} />
        </WebAccessLink>
        <FrameTooltip>{label}</FrameTooltip>
      </span>
    );
  return (
    <IconButton
      label={label}
      icon={icon}
      align="end"
      className={look}
      groupClassName={`${look}-group`}
      aria-describedby={titleId}
      onClick={(event) => {
        onOpen({ record, control: event.currentTarget, access: access.kind });
      }}
    />
  );
}
