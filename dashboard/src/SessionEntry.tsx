// One kept session on its story card, in one of two placements.
// Its native observations and supported controls stay distinct from story facts.
// - Ongoing, on its story's card (`./StoryCardSessions.tsx`), which names its
//   story: the card's border shows its Working (`./storyCardLiveWork.ts`), the
//   Selected story actions reopen it (`./SelectedWorkActions.tsx`), a
//   single story-card assignment it repeats leaves its host and model unsaid,
//   and the entry the developer's own launch just listed takes the keyboard.
// - Completed (`./CompletedSessionCard.tsx`): its card decides its own facts,
//   credit and actions and whether the card already names its story.
// Retained entries show their listing facts.

import { cloudName, cloudTakesSettings } from "./cloudStory.ts";
import { isCloudSession } from "./hostSession.ts";
import { CloudOpeningSettings } from "./CloudOpeningSettings.tsx";
import { hasCompletionMessage } from "./completionReport.ts";
import { completionOf } from "./sessionListing.ts";
import { sessionKey } from "./sessionReference.ts";
import {
  hostName,
  marksLocalDone,
  offersMarkDone,
} from "./sessionCapabilities.ts";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { IconButton } from "./Icon.tsx";
import {
  launchSubject,
  recordDeletable,
  type LaunchWithState,
} from "./agentLaunch.ts";
import { nativeDoneMarkPending } from "./doneMark.ts";
import { shownSession } from "./ShownSession.tsx";
import { LaunchSession, LaunchSessionNotice } from "./LaunchSession.tsx";
import { SessionAttentionMessage } from "./SessionAttentionMessage.tsx";
import { showsSession } from "./pageEntries.ts";
import { usePageSessions } from "./pageSessions.ts";
import {
  DeleteRecord,
  MarkDone,
  RecoverSession,
  StopSession,
  offersStopSession,
} from "./sessionRecordActions.tsx";
import type { AgentAssignment } from "./agentAssignments.ts";
import { assignedAgent } from "./launchRecord.ts";
import { useFrameDescription } from "./protectedFrame.ts";
import "./agent-launch.css";

export type SessionEntryPlacement =
  | {
      readonly kind: "ongoing";
      readonly assignments: readonly AgentAssignment[];
      // Set, the entry takes the keyboard.
      readonly takesFocus: boolean;
    }
  | {
      readonly kind: "completed";
      // Set where the card listing the entry already names its session's story.
      readonly cardNamesStory: boolean;
      readonly facts: ReactNode;
      readonly actions: ReactNode;
    };

// What a placement decides about the entry it shows; a completed card credits
// its session's host itself.
function placed(placement: SessionEntryPlacement) {
  if (placement.kind === "ongoing")
    return {
      ongoing: true,
      cardNamesStory: true,
      takesFocus: placement.takesFocus,
      assignment:
        placement.assignments.length === 1
          ? placement.assignments[0]
          : undefined,
      facts: undefined,
      actions: undefined,
    } as const;
  return {
    ongoing: false,
    cardNamesStory: placement.cardNamesStory,
    takesFocus: false,
    assignment: undefined,
    facts: placement.facts,
    actions: placement.actions,
  } as const;
}

export function SessionEntry({
  record,
  placement,
}: {
  readonly record: LaunchWithState;
  readonly placement: SessionEntryPlacement;
}) {
  const entry = useRef<HTMLElement>(null);
  const { title, identity, name, modelWords } = launchSubject(record.request);
  const cloud = isCloudSession(record.session);
  const { ongoing, cardNamesStory, takesFocus, assignment, facts, actions } =
    placed(placement);
  const repeatedHost =
    assignment !== undefined &&
    assignment.agent === assignedAgent(record.start ?? record.preparation) &&
    assignment.host === record.session.host;
  const repeatedModel =
    repeatedHost &&
    record.request.model !== undefined &&
    assignment.model === record.request.model;
  const markedDone = record.doneAt !== undefined;
  const report = completionOf(record);
  const { entryClass, stateWords } = shownSession(record, ongoing);
  const { shownSession: shown, hostOperations } = usePageSessions();
  const localDone = marksLocalDone(hostOperations, record.session);
  const key = sessionKey(record.session);
  const current = shown?.key === key;
  const inFinalReport = current && shown.kind === "final-report";
  const inTerminal = current && shown.kind === "terminal";
  // The entry's status line, which says what its last mark or delete came to;
  // nothing clears it but the next control asking.
  const [said, say] = useState<string | undefined>();
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsControl = useRef<HTMLButtonElement>(null);
  const actionsId = useId();
  const described = useFrameDescription();
  const hasActions =
    offersStopSession(record, hostOperations) ||
    offersMarkDone(hostOperations, record) ||
    recordDeletable(record);

  useEffect(() => {
    if (takesFocus) entry.current?.focus();
  }, [takesFocus]);

  return (
    <article
      ref={entry}
      className={[entryClass, current && "in-side-panel"]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        cardNamesStory ? `${name} session` : `${name} session for ${title}`
      }
      tabIndex={-1}
      {...showsSession(key)}
    >
      {!cardNamesStory && (
        <>
          <h3>{title}</h3>
          {identity !== undefined && (
            <p className="record-identity">{identity}</p>
          )}
        </>
      )}
      <div className="session-entry-summary">
        <div className="session-entry-summary-facts">
          {stateWords}
          {ongoing && !repeatedHost && (
            <p className="session-entry-host">
              {cloud
                ? cloudName(record.session.host)
                : hostName(record.session.host)}
            </p>
          )}
          {!cloud && !repeatedModel && modelWords !== undefined && (
            <p className="session-entry-model">{modelWords}</p>
          )}
        </div>
        {hasActions && (
          <IconButton
            ref={actionsControl}
            label="More session actions"
            icon={Ellipsis}
            align="end"
            aria-expanded={actionsOpen}
            aria-controls={actionsId}
            aria-describedby={described}
            onClick={() => {
              setActionsOpen(!actionsOpen);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && actionsOpen) {
                event.stopPropagation();
                setActionsOpen(false);
              }
            }}
          />
        )}
      </div>
      {cloud && cloudTakesSettings(record.session.host) && (
        <CloudOpeningSettings request={record.request} />
      )}
      {facts}
      {hasCompletionMessage(report) && (
        <SessionAttentionMessage record={record} report={report} say={say} />
      )}
      {inTerminal && <p className="shown-session-content">Shown in terminal</p>}
      {inFinalReport && (
        <p className="shown-session-content">Shown in final report</p>
      )}
      <LaunchSessionNotice record={record} />
      <div className="session-entry-controls">
        <LaunchSession record={record} reopensInActions={ongoing} />
        {actions}
        <RecoverSession record={record} say={say} />
      </div>
      {markedDone && localDone && (
        <p>
          Done is a dashboard-local name only; marking it done did not stop the
          native session.
        </p>
      )}
      {record.doneProblem !== undefined && (
        // A pending native mark is still to come, not a problem.
        <p
          role="status"
          className={
            record.doneProblem === nativeDoneMarkPending
              ? undefined
              : "launch-problem"
          }
        >
          {record.doneProblem}
        </p>
      )}
      {record.stopUnconfirmed !== undefined && (
        <p role="status" className="launch-problem">
          {record.stopUnconfirmed}
        </p>
      )}
      <div
        id={actionsId}
        className="session-entry-actions"
        hidden={!actionsOpen || !hasActions}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          setActionsOpen(false);
          actionsControl.current?.focus();
        }}
      >
        <StopSession record={record} say={say} />
        <MarkDone record={record} say={say} />
        <DeleteRecord record={record} say={say} />
      </div>
      <p role="status" className="launch-problem">
        {said}
      </p>
    </article>
  );
}
