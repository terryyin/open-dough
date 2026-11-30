// A Start's button and tooltip. On a story card its words follow the
// workflow's glyph and a note shows in the tooltip. In the Dashboard action
// row it takes the row's control form (`DashboardActionButton`), with its
// note in that tooltip.
import type { RefObject } from "react";
import type { LaunchWorkflow } from "./agentLaunch.ts";
import { DashboardActionButton, FrameTooltip, Icon } from "./Icon.tsx";
import { openDialogFromActivation } from "./launchDialogLauncher.ts";
import { startIcons } from "./startLaunchIcons.ts";

export function StartLaunchButton({
  launcher,
  workflow,
  named,
  note,
  noteId,
  described,
  unavailable,
  openDialog,
  inDashboardActions,
}: {
  readonly launcher: RefObject<HTMLButtonElement | null>;
  readonly workflow: LaunchWorkflow;
  readonly named: string;
  readonly note: string | undefined;
  readonly noteId: string;
  readonly described: string | undefined;
  readonly unavailable: boolean;
  readonly openDialog: () => void;
  readonly inDashboardActions: boolean;
}) {
  const label = `Start ${named}`;
  const noted = note !== undefined ? "start-launch-noted" : undefined;
  const trigger = {
    ref: launcher,
    "aria-haspopup": "dialog",
    "aria-describedby": described,
    disabled: unavailable,
    ...openDialogFromActivation(openDialog, unavailable),
  } as const;
  if (inDashboardActions)
    return (
      <DashboardActionButton
        {...trigger}
        name={label}
        label={label}
        icon={startIcons[workflow]}
        note={note}
        noteId={noteId}
        className={noted}
      />
    );
  return (
    <span className="tooltip-control tooltip-start">
      <button
        {...trigger}
        type="button"
        className={
          noted ? `start-launch-button ${noted}` : "start-launch-button"
        }
      >
        <Icon icon={startIcons[workflow]} />
        {label}
      </button>
      {note !== undefined && <FrameTooltip id={noteId}>{note}</FrameTooltip>}
    </span>
  );
}
