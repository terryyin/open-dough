// A session entry's message part, the same on a card or in either column:
// the session's attention message under its report's completion label. The
// label is the part's disclosure button (./frame-controls.css). While the
// report is unread the part is expanded, offers Mark as read, and does not
// collapse; read, or on a session marked done, it is collapsed until the
// developer expands it. A Done disclosure follows new receipts while open.
// A newer open-session report is unread again.

import { ChevronRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import {
  completionLabel,
  reportUnread,
  type CompletionReport,
  type ListedCompletion,
} from "./completionReport.ts";
import { Icon } from "./Icon.tsx";
import { notMarkedRead, useMarking, usePageSessions } from "./pageSessions.ts";
import { deferredCompletion } from "./sessionListing.ts";
import { useInspectRetainedSession } from "./retainedHistory.ts";
import { useFrameDescription } from "./protectedFrame.ts";
import "./frame-controls.css";
import "./session-attention-message.css";

export function SessionAttentionMessage({
  record,
  report,
  say,
}: {
  readonly record: LaunchWithState;
  readonly report: CompletionReport | ListedCompletion;
  // Says in the entry's status line what Mark as read came to.
  readonly say: (words: string | undefined) => void;
}) {
  const { markRead } = usePageSessions();
  const { marking, follow } = useMarking();
  const unread = reportUnread(record);
  // The developer's last choice, for the report it was made on.
  const [chosen, setChosen] = useState<
    { readonly receipt: string; readonly expanded: boolean } | undefined
  >();
  const expanded =
    unread ||
    (chosen?.expanded === true &&
      (record.doneAt !== undefined || chosen.receipt === report.receipt));
  const message = record.completion?.message;
  const heading = useRef<HTMLButtonElement>(null);
  const textId = useId();
  const described = useFrameDescription();
  return (
    <div className="session-attention-message">
      <p>
        <button
          ref={heading}
          type="button"
          className="session-attention-heading frame-disclosure-button"
          aria-expanded={expanded}
          aria-controls={expanded ? textId : undefined}
          aria-disabled={unread}
          onClick={() => {
            if (!unread)
              setChosen({ receipt: report.receipt, expanded: !expanded });
          }}
        >
          <Icon icon={ChevronRight} />
          {completionLabel(report)}
        </button>
      </p>
      {expanded && (
        <div id={textId}>
          {message === undefined ? (
            <RetainedDetail record={record} />
          ) : (
            <pre
              // A long message scrolls here, never the entry; the keyboard can
              // reach it.
              role="region"
              aria-label="Attention message"
              tabIndex={0}
            >
              {message}
            </pre>
          )}
          {unread && (
            <p className="launch-open">
              <button
                type="button"
                aria-describedby={described}
                disabled={marking === "marking"}
                onClick={(event) => {
                  say(undefined);
                  follow(
                    markRead({ record, control: event.currentTarget }),
                    (marked) => {
                      if (marked) heading.current?.focus();
                      else say(notMarkedRead);
                    },
                  );
                }}
              >
                Mark as read
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Mounted only for the inspected report or follow-up. A follow-up also
// requests landing detail when no completion message is deferred.
export function RetainedDetail({
  record,
}: {
  readonly record: Pick<
    LaunchWithState,
    "session" | "doneAt" | "completion" | "completionListing"
  >;
}) {
  const retry = useInspectRetainedSession(record);
  if (deferredCompletion(record) === undefined) return null;
  return retry === undefined ? (
    <p role="status">Reading report…</p>
  ) : (
    <p role="status">
      Could not read this report.{" "}
      <button type="button" onClick={retry}>
        Retry report
      </button>
    </p>
  );
}
