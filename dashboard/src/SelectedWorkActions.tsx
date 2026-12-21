// The selected story's work actions, which lead its group in the Dashboard
// action row (`./SelectedStoryActions.tsx`): a Backlog story's Starts
// (`./SelectedBacklogStarts.tsx`), or a Taken story's kept Start
// (`./SelectedKeptStart.tsx`), or, while the story has an ongoing session, its
// current session's terminal or web link in their place. `offersWork` tells
// whether any shows, so the row divides them from the actions after them.

import type { ComponentProps } from "react";
import type { WorkEntry } from "./publishedWork.ts";
import { DashboardAction, DashboardActionButton } from "./DashboardAction.tsx";
import { Icon } from "./Icon.tsx";
import { sessionAccessControl, WebAccessLink } from "./LaunchSession.tsx";
import { usePageSessions } from "./pageSessions.ts";
import { SelectedBacklogStarts } from "./SelectedBacklogStarts.tsx";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";
import type { currentSessionOf } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";

type WorkActions = {
  readonly backlog: boolean;
  readonly kept: ComponentProps<typeof SelectedKeptStart>["kept"] | undefined;
  readonly current: ReturnType<typeof currentSessionOf>;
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
      {current !== undefined && (
        <CurrentSession
          key={sessionKey(current.record.session)}
          current={current}
        />
      )}
    </>
  );
}

function CurrentSession({
  current: { record, access },
}: {
  readonly current: NonNullable<WorkActions["current"]>;
}) {
  const { openSession } = usePageSessions();
  const { label, icon } = sessionAccessControl(record, access);
  if (access.kind === "web")
    return (
      <DashboardAction name={label}>
        <WebAccessLink
          url={access.url}
          className="frame-button"
          aria-label={label}
        >
          <Icon icon={icon} />
          <span className="dashboard-action-label">{label}</span>
        </WebAccessLink>
      </DashboardAction>
    );
  return (
    <DashboardActionButton
      name={label}
      icon={icon}
      onClick={(event) => {
        openSession({
          record,
          control: event.currentTarget,
          access: access.kind,
        });
      }}
    />
  );
}
