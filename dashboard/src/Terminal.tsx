// The page's one native session terminal: output, input and size follow its
// mounted attachment, which reports readiness and keeps startup interactive.
// The header names its session and agent, and offers Prompts, Done where
// supported, maximize/restore and Close. Submit and close and Command+Enter
// within a ready terminal panel send one Enter and wait for confirmation.
// Closing or replacing the view detaches without ending the session; plain
// Escape still goes to the native terminal.
// On coarse-pointer phones the key toolbar, Paste and optional composer
// share the terminal input path, and Select pauses the output in place as
// text the device selects. The panel fits the visual viewport as the soft
// keyboard or orientation changes.
// Disconnected or ended attachments can reopen the same session; dictation
// and Paste that cannot be offered name that action.
// The saved terminal theme applies to this content and its Side panel border.
// Done asks first when completion is unknown, closes the view after success,
// and leaves the terminal visible with recovery guidance when marking fails.

import { SidePanelHeader } from "./SidePanelHeader.tsx";
import { useId, useRef, type CSSProperties } from "react";
import { CircleCheck } from "lucide-react";
import { marksRecordDone } from "./sessionCapabilities.ts";
import { SidePanelControls } from "./SidePanelControls.tsx";
import { SidePanelTitle } from "./SidePanelTitle.tsx";
import "@xterm/xterm/css/xterm.css";
import { PanelDivider } from "./PanelDivider.tsx";
import "./agent-launch.css";
import "./frame-controls.css";
import "./side-panel.css";
import "./agent-terminal.css";
import { IconButton } from "./Icon.tsx";
import { launchSubject, type LaunchWithState } from "./agentLaunch.ts";
import { InPlaceQuestion, useAskInPlace } from "./AskInPlace.tsx";
import { AgentPortrait } from "./AgentPortrait.tsx";
import { usePortraitPreview } from "./terminalPortraitPreview.ts";
import { useRowsHeight } from "./terminalRowsHeight.ts";
import { assignedAgent } from "./launchRecord.ts";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { useAttachedTerminal } from "./useAttachedTerminal.ts";
import { useTerminalRecovery } from "./useTerminalRecovery.ts";
import {
  doneAnswers,
  useDoneMark,
  usePageSessions,
  type MarkSessionDone,
  type SessionOperation,
  type SessionRequest,
} from "./pageSessions.ts";
import type { TerminalWorkspaceUnavailable } from "./agentTerminal.ts";
import { useShownTerminalTheme } from "./savedTerminalTheme.ts";
import { terminalPalette } from "./terminalThemes.ts";
import { useTerminalDictation } from "./useTerminalDictation.tsx";
import { useTerminalPaste } from "./useTerminalPaste.ts";
import { TerminalKeyToolbar } from "./TerminalKeyToolbar.tsx";
import {
  TerminalPausedText,
  usePausedTerminalText,
} from "./TerminalPausedText.tsx";
import { useTerminalVisualViewportFit } from "./useTerminalVisualViewportFit.ts";
import { usePageLaunches } from "./pageLaunches.ts";
import { useSubmitAndCloseTerminal } from "./useSubmitAndCloseTerminal.ts";
import { TerminalStatus } from "./TerminalStatus.tsx";

export function Terminal({
  session,
  current,
  onAttached,
  maximized,
  onMaximize,
  offerMaximize,
  onClose,
  onMarkDone,
  onWorkspaceUnavailable,
}: {
  // The request that opened the panel, which the panel asks its operations
  // with.
  readonly session: SessionRequest;
  // The session as the page reads it now, which Mark as done decides by.
  readonly current: LaunchWithState;
  // Told once each attachment first shows the session's output; it keeps its
  // identity across renders.
  readonly onAttached: SessionOperation<void>;
  // Whether the panel takes the page column's room, and how it asks to
  // change that.
  readonly maximized: boolean;
  readonly onMaximize: (maximized: boolean) => void;
  // False while covering: Maximize/Restore is not offered.
  readonly offerMaximize: boolean;
  readonly onClose: () => void;
  // Answers whether the session was marked done; the panel closes if it was.
  readonly onMarkDone: MarkSessionDone;
  readonly onWorkspaceUnavailable: (
    request: SessionRequest,
    workspace: TerminalWorkspaceUnavailable,
  ) => void;
}) {
  const { record } = session;
  const { hostOperations } = usePageSessions();
  const { rereadSessions } = usePageLaunches();
  const panel = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const inputHelp = useId();
  const identity = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const { attempt, setEnding, onAttachRefusal, status, recovery, attachAgain } =
    useTerminalRecovery();
  // While marking, the attachment's ending the mark causes is not shown.
  const { asksFirst, marking, mark } = useDoneMark(current, hostOperations);
  const asking = useAskInPlace(asksFirst, () => mark(onMarkDone(session)));
  const { insertText, acceptsInput, getPaste, getHeldText } =
    useAttachedTerminal(
      screen,
      session,
      attempt,
      onAttached,
      setEnding,
      onWorkspaceUnavailable,
      onAttachRefusal,
    );
  const submitAndClose = useSubmitAndCloseTerminal({
    panel,
    current,
    insertText,
    acceptsInput,
    rereadSessions,
    onClose,
    attachmentLost: status !== undefined,
  });
  useTerminalVisualViewportFit(panel);
  useRowsHeight(identity, names);
  usePortraitPreview(identity);
  const dictation = useTerminalDictation(insertText, recovery);
  const paste = useTerminalPaste(record, getPaste, recovery);
  const { paused, pauseOrReturn } = usePausedTerminalText(getHeldText);
  const { title, name } = launchSubject(record.request);
  const agent = assignedAgent(record.start ?? record.preparation);
  const agentName = agentNameOf(agent);
  const { background, foreground } = terminalPalette(useShownTerminalTheme());
  return (
    <section ref={panel} className="side-panel" aria-label="Terminal">
      <PanelDivider />
      <SidePanelHeader>
        <div ref={identity} className="terminal-identity">
          {agentName !== undefined && (
            <AgentPortrait name={agentName} label={agent} />
          )}
          <div ref={names} className="side-panel-names">
            <SidePanelTitle title={title} />
            <p className="quiet">{name} session</p>
          </div>
        </div>
        <div
          ref={actions}
          className="side-panel-actions"
          role="group"
          aria-label="Session actions"
          tabIndex={-1}
          title="Alt+F10 focuses session actions from terminal input"
        >
          {dictation.control}
          {/* Unlike the entry (`offersMarkDone`), the panel offers the
              mark whenever the record can be marked, including a done
              record reopened here. */}
          {marksRecordDone(hostOperations, current) && (
            <IconButton
              ref={asking.control}
              label="Mark as done"
              icon={CircleCheck}
              disabled={marking === "marking" || asking.shown}
              onClick={(event) => {
                asking.press(event.currentTarget);
              }}
            />
          )}
          <SidePanelControls
            maximized={maximized}
            onMaximize={onMaximize}
            offerMaximize={offerMaximize}
            onClose={onClose}
          />
        </div>
      </SidePanelHeader>
      <div className="terminal-submit-action">
        <button
          type="button"
          className="frame-button"
          onClick={submitAndClose.submitAndClose}
        >
          Submit and close
        </button>
      </div>
      {asking.shown && (
        <InPlaceQuestion
          asking={asking}
          {...doneAnswers}
          placed="side-panel-question"
        />
      )}
      <TerminalStatus
        dictationFeedback={dictation.feedback}
        pasteFeedback={paste.feedback}
        submitAndCloseFeedback={submitAndClose.feedback}
        marking={marking}
        status={status}
        onAttachAgain={attachAgain}
      />
      <p id={inputHelp} className="visually-hidden">
        Press Alt+F10 to focus session actions, then Tab to Dictate into
        terminal, then Prompts.
      </p>
      <div
        className="terminal-output"
        style={
          {
            "--terminal-background": background,
            "--terminal-foreground": foreground,
          } as CSSProperties
        }
      >
        <div
          ref={screen}
          aria-describedby={inputHelp}
          onKeyDownCapture={(event) => {
            if (
              event.key === "F10" &&
              event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey
            ) {
              event.preventDefault();
              event.stopPropagation();
              if (!event.repeat) actions.current?.focus();
            }
          }}
          className="terminal-screen"
        />
        <TerminalPausedText paused={paused} />
      </div>
      <TerminalKeyToolbar
        insert={insertText}
        onPaste={() => {
          void paste.read();
        }}
        selecting={paused !== undefined}
        onSelect={pauseOrReturn}
      />
    </section>
  );
}
