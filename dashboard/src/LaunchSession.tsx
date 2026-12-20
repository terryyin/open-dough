// A launch record's native session and its host's continuation capabilities.
// Every session entry (`./SessionEntry.tsx`) uses this presentation; embedded
// terminal access additionally requires the host capability and `attachOpens`.

import {
  sessionAccess,
  workspaceLimitation,
  type SessionAccess,
} from "./sessionAccess.ts";
import { type LaunchWithState } from "./agentLaunch.ts";
import { isCloudSession } from "./hostSession.ts";
import { usePageSessions } from "./pageSessions.ts";
import { useFrameDescription } from "./protectedFrame.ts";
import {
  ArrowUpRight,
  FileText,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { Icon } from "./Icon.tsx";
import "./agent-launch.css";

// What a control that opens a session's access says and shows.
export const sessionAccessControl: Record<
  SessionAccess,
  { readonly label: string; readonly icon: LucideIcon }
> = {
  terminal: { label: "Open terminal", icon: Terminal },
  "final-report": { label: "Read final report", icon: FileText },
};

export function LaunchSession({
  record,
  terminalInActions,
}: {
  readonly record: LaunchWithState;
  // Set where the Selected story actions open this session's terminal.
  readonly terminalInActions?: boolean | undefined;
}) {
  const { openSession, hostOperations } = usePageSessions();
  const access = sessionAccess(record, hostOperations);
  const described = useFrameDescription();
  if (
    access === undefined ||
    (access === "terminal" && terminalInActions === true)
  )
    return null;
  return (
    <p className="launch-open session-primary-action">
      <button
        type="button"
        className="frame-button frame-button-primary"
        aria-describedby={described}
        onClick={(event) => {
          openSession({ record, control: event.currentTarget, access });
        }}
      >
        <Icon icon={sessionAccessControl[access].icon} />
        {sessionAccessControl[access].label}
        <Icon icon={ArrowUpRight} />
      </button>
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
      {limitation !== undefined && <p className="quiet">{limitation}</p>}
    </>
  );
}
