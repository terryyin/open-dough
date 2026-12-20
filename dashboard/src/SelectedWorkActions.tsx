// The selected story's work actions, which lead its group in the Dashboard
// action row (`./SelectedStoryActions.tsx`): a Backlog story's Starts
// (`./SelectedBacklogStarts.tsx`), or a Taken story's kept Start
// (`./SelectedKeptStart.tsx`), or, while the story has an ongoing session, that
// session's current terminal in their place. `offersWork` tells whether
// any shows, so the row divides them from the actions after them.

import type { ComponentProps } from "react";
import type { WorkEntry } from "./publishedWork.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { usePageSessions } from "./pageSessions.ts";
import { SelectedBacklogStarts } from "./SelectedBacklogStarts.tsx";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";
import type { currentTerminalOf } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";

const terminal = sessionAccessControl.terminal;

type WorkActions = {
  readonly backlog: boolean;
  readonly kept: ComponentProps<typeof SelectedKeptStart>["kept"] | undefined;
  readonly current: ReturnType<typeof currentTerminalOf>;
};

export const offersWork = ({ backlog, kept, current }: WorkActions) =>
  backlog || kept !== undefined || current !== undefined;

export function SelectedWorkActions({
  sourceId,
  target,
  entry,
  launches,
  backlog,
  kept,
  current,
}: WorkActions & {
  readonly sourceId: string;
  readonly target: string;
  readonly entry: WorkEntry;
  readonly launches: ComponentProps<typeof SelectedBacklogStarts>["launches"] &
    ComponentProps<typeof SelectedKeptStart>["launches"];
}) {
  const { openSession } = usePageSessions();
  // The click handler closes over this binding. A property read inside it is
  // not narrowed, so the action keeps the session this render offered.
  const terminalSession = current;
  return (
    <>
      {backlog && (
        // Keyed by its story, so its dialogs and launches stay with it.
        <SelectedBacklogStarts
          key={`starts ${entry.identity}`}
          sourceId={sourceId}
          target={target}
          entry={entry}
          dependencyProblem={dependencyStartReason(startEligibilityOf(entry))}
          launches={launches}
        />
      )}
      {kept !== undefined && (
        // Keyed by its story, so its dialog and launch stay with that story.
        <SelectedKeptStart
          key={entry.identity}
          sourceId={sourceId}
          target={target}
          entry={entry}
          kept={kept}
          launches={launches}
        />
      )}
      {/* Keyed by its session, so a Side panel opened for another session
        returns the keyboard to its own fallback once this one is gone. */}
      {terminalSession !== undefined && (
        <DashboardActionButton
          key={sessionKey(terminalSession.session)}
          name={terminal.label}
          icon={terminal.icon}
          onClick={(event) => {
            openSession({
              record: terminalSession,
              control: event.currentTarget,
              access: "terminal",
            });
          }}
        />
      )}
    </>
  );
}
