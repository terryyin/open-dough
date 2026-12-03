// Session history in Review changes with no story selected: the project's
// published session records pruned from its trunk
// (`./sessionHistoryReadSource.ts`). Nothing is read until the developer
// opens it from its entry beside the test browser revision. The view owns its paging: each page continues on the pin the
// first page answered, and older results add to those shown. No results and
// an unavailable history read differently; either failure offers Try again
// for the page that failed. A row's Review session changes opens its
// comparison in place of the list (`./SessionHistoryComparison.tsx`) on the
// pin its page answered; Back to session history returns to the list as left.
import { History } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Icon } from "./Icon.tsx";
import { useSessionHistoryReads } from "./pageReads.tsx";
import type { SessionHistoryPage } from "./sessionHistoryReadSource.ts";
import {
  PublishedSessionFacts,
  publishedSessionName,
} from "./PublishedSessionFacts.tsx";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { ReviewSyncFailure } from "./storyReviewContract.ts";
import { ReviewSyncNotice } from "./StoryReviewFeedback.tsx";
import { ReviewChangesButton } from "./ReviewChangesButton.tsx";
import { SessionHistoryComparison } from "./SessionHistoryComparison.tsx";
import "./agent-launch.css";
import "./session-history.css";

type Shown = {
  readonly sessions: readonly PublishedSessionRecord[];
  readonly next: SessionHistoryPage | undefined;
  // The pin the first page answered, which every shown row belongs to.
  readonly pin?: string;
  // The sync failure the first page's last confirmation answered during.
  readonly syncFailure?: ReviewSyncFailure | undefined;
};

type Reading =
  | {
      readonly status: "reading";
      readonly page: SessionHistoryPage | undefined;
    }
  | { readonly status: "read" }
  | {
      readonly status: "unavailable";
      readonly page: SessionHistoryPage | undefined;
      readonly reason: string;
    };

const unreadReason = "The session history could not be read.";

export function SessionHistory({
  source,
}: {
  readonly source: PublishedSource;
}) {
  const reads = useSessionHistoryReads();
  const regionId = useId();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Shown>({ sessions: [], next: undefined });
  const [reading, setReading] = useState<Reading | undefined>(undefined);
  const [opened, setOpened] = useState<PublishedSessionRecord | undefined>();
  const asking = reading?.status === "reading" ? reading : undefined;
  useEffect(() => {
    if (asking === undefined) return;
    const { page } = asking;
    const controller = new AbortController();
    reads.readPage(source, page, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        if (answer.kind === "unavailable") {
          setReading({ status: "unavailable", page, reason: answer.reason });
          return;
        }
        setShown((earlier) => ({
          sessions: [
            ...(page === undefined ? [] : earlier.sessions),
            ...answer.sessions,
          ],
          syncFailure:
            page === undefined ? answer.syncFailure : earlier.syncFailure,
          pin: answer.pin,
          next:
            answer.continuation === undefined
              ? undefined
              : { revision: answer.pin, after: answer.continuation },
        }));
        setReading({ status: "read" });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const reason = error instanceof Error ? error.message : unreadReason;
        setReading({ status: "unavailable", page, reason });
      },
    );
    return () => {
      controller.abort();
    };
  }, [asking, reads, source]);
  const toggle = () => {
    if (!open && reading === undefined)
      setReading({ status: "reading", page: undefined });
    setOpen(!open);
  };
  return (
    <>
      <button
        type="button"
        className="session-history-toggle"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={toggle}
      >
        <Icon icon={History} />
        <span className="session-history-toggle-words">Session history</span>
      </button>
      {open && (
        <section
          id={regionId}
          className="session-history"
          aria-label="Session history"
        >
          {opened !== undefined && shown.pin !== undefined && (
            <>
              <button
                type="button"
                onClick={() => {
                  setOpened(undefined);
                }}
              >
                Back to session history
              </button>
              <SessionHistoryComparison
                scope={{
                  source: source.id,
                  recovered: opened.sessionId,
                  pin: shown.pin,
                }}
                session={opened}
              />
            </>
          )}
          <div hidden={opened !== undefined}>
            {shown.syncFailure !== undefined && (
              <p role="status" className="quiet">
                <ReviewSyncNotice failure={shown.syncFailure} />
              </p>
            )}
            {shown.sessions.length > 0 && (
              <ol className="session-history-results">
                {shown.sessions.map((session) => (
                  <li key={session.sessionId}>
                    <HistoricalSession
                      session={session}
                      onOpen={() => {
                        setOpened(session);
                      }}
                    />
                  </li>
                ))}
              </ol>
            )}
            {reading?.status === "reading" && (
              <p role="status" className="quiet">
                Reading session history…
              </p>
            )}
            {reading?.status === "read" && shown.sessions.length === 0 && (
              <p role="status" className="quiet">
                No pruned sessions in this project&apos;s history.
              </p>
            )}
            {reading?.status === "unavailable" && (
              <div role="alert">
                <p>{reading.reason}</p>
                <button
                  type="button"
                  onClick={() => {
                    setReading({ status: "reading", page: reading.page });
                  }}
                >
                  Try again
                </button>
              </div>
            )}
            {reading?.status === "read" && shown.next !== undefined && (
              <button
                type="button"
                onClick={() => {
                  setReading({ status: "reading", page: shown.next });
                }}
              >
                Show older sessions
              </button>
            )}
          </div>
        </section>
      )}
    </>
  );
}

// A pruned record as Recently done names a published session, with the story
// it recorded when it has one.
function HistoricalSession({
  session,
  onOpen,
}: {
  readonly session: PublishedSessionRecord;
  readonly onOpen: () => void;
}) {
  return (
    <article
      className="session-entry"
      aria-label={publishedSessionName(session)}
    >
      <PublishedSessionFacts session={session} namesStory />
      <ReviewChangesButton label="Review session changes" onClick={onOpen} />
    </article>
  );
}
