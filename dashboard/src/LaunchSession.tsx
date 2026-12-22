// A launch record's native session and its host's continuation capabilities.
// Every session entry (`./SessionEntry.tsx`) uses this presentation; embedded
// terminal access additionally requires the host capability and `attachOpens`,
// and a session its host shows only on the web is a link there.

import {
  sessionAccess,
  workspaceLimitation,
  type SessionAccess,
  type SidePanelAccess,
} from "./sessionAccess.ts";
import { openHostedSessionWords } from "./cloudStory.ts";
import { type LaunchWithState } from "./agentLaunch.ts";
import type { BranchStays } from "./hostedLaunch.ts";
import { isCloudSession, isCursorCloudSession } from "./hostSession.ts";
import { usePageSessions } from "./pageSessions.ts";
import { useFrameDescription, useFrameReason } from "./protectedFrame.ts";
import { leaveDashboard } from "./sourceLink.ts";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  FileText,
  Globe,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { Icon } from "./Icon.tsx";
import "./agent-launch.css";

type AccessControl = { readonly label: string; readonly icon: LucideIcon };

const sidePanelControls: Record<SidePanelAccess, AccessControl> = {
  terminal: { label: "Open terminal", icon: Terminal },
  "final-report": { label: "Read final report", icon: FileText },
};

// What the control that opens `record` by `access` says and shows.
export const sessionAccessControl = (
  { session }: LaunchWithState,
  { kind }: SessionAccess,
): AccessControl =>
  kind === "web"
    ? { label: openHostedSessionWords(session.host), icon: Globe }
    : sidePanelControls[kind];

// The link that opens a hosted session at its saved address in a new tab, in
// the look of the control it stands in for. It asks nothing of the dashboard.
// A protected frame withholds the address, as it disables its buttons.
export function WebAccessLink({
  url,
  className,
  children,
  "aria-label": label,
  "aria-describedby": own,
}: {
  readonly url: string;
  readonly className: string;
  readonly children: ReactNode;
  readonly "aria-label"?: string;
  readonly "aria-describedby"?: string;
}) {
  const described = useFrameDescription(own);
  const held = useFrameReason() !== undefined;
  return (
    <a
      {...(held
        ? { role: "link", "aria-disabled": true }
        : { href: url, ...leaveDashboard })}
      className={className}
      aria-label={label}
      aria-describedby={described}
    >
      {children}
    </a>
  );
}

export function LaunchSession({
  record,
  reopensInActions,
}: {
  readonly record: LaunchWithState;
  // Set where the Selected story actions reopen this session.
  readonly reopensInActions?: boolean | undefined;
}) {
  const { openSession, hostOperations } = usePageSessions();
  const access = sessionAccess(record, hostOperations);
  const described = useFrameDescription();
  if (
    access === undefined ||
    (access.kind !== "final-report" && reopensInActions === true)
  )
    return null;
  const look = "frame-button frame-button-primary";
  const { label, icon } = sessionAccessControl(record, access);
  const content = (
    <>
      <Icon icon={icon} />
      {label}
      <Icon icon={ArrowUpRight} />
    </>
  );
  return (
    <p className="launch-open session-primary-action">
      {access.kind === "web" ? (
        <WebAccessLink url={access.url} className={look}>
          {content}
        </WebAccessLink>
      ) : (
        <button
          type="button"
          className={look}
          aria-describedby={described}
          onClick={(event) => {
            openSession({
              record,
              control: event.currentTarget,
              access: access.kind,
            });
          }}
        >
          {content}
        </button>
      )}
    </p>
  );
}

// Why a closed story's branch is still on origin: a fact to act on in Git.
function BranchStaysNotice({ stays }: { readonly stays: BranchStays }) {
  const name = <code>{stays.branch}</code>;
  return (
    <p className="launch-problem">
      {stays.kind === "unmerged" ? (
        <>
          Branch {name} stays on origin: it holds commits {stays.trunk} lacks.
        </>
      ) : (
        <>
          Branch {name} could not be deleted from origin: {stays.answer}
        </>
      )}
    </p>
  );
}

// Uncertainty and access/recovery limitations remain in the scan view; closing
// details must never hide an instruction the developer needs to act on.
export function LaunchSessionNotice({
  record,
}: {
  readonly record: LaunchWithState;
}) {
  const limitation = workspaceLimitation(record);
  const branch = isCursorCloudSession(record.session)
    ? record.session.branch
    : undefined;
  const continuation =
    "continuation" in record.session ? record.session.continuation : undefined;
  const input = record.firstInput;
  const inputUncertain =
    continuation !== undefined &&
    input?.state !== "confirmed" &&
    !(input?.intent === "blank" && input.state === "not-requested");
  return (
    <>
      {isCloudSession(record.session) &&
        input?.state === "confirmed" &&
        input.explanation !== undefined && (
          <p className="launch-problem">{input.explanation}</p>
        )}
      {inputUncertain && (
        <p className="launch-problem">
          {input?.intent === "blank"
            ? "Blank conversation persistence unconfirmed"
            : input?.state === "awaiting"
              ? "First input awaiting submission"
              : "First input acceptance uncertain"}
        </p>
      )}
      {inputUncertain && input?.explanation !== undefined && (
        <p className="quiet">{input.explanation}</p>
      )}
      {continuation !== undefined &&
        "notice" in continuation &&
        continuation.notice !== undefined && (
          <p className="quiet">{continuation.notice}</p>
        )}
      {record.hostedLaunch?.stays !== undefined && (
        <BranchStaysNotice stays={record.hostedLaunch.stays} />
      )}
      {branch !== undefined && (
        <p className="session-provider-branch">{branch}</p>
      )}
      {limitation !== undefined && <p className="quiet">{limitation}</p>}
    </>
  );
}
