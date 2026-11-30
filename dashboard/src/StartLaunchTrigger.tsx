// What opens a Start's launch dialog (`./StartLaunch.tsx`). The card's
// trigger is a button that leads with its workflow's glyph and shows the
// workflow's note as its tooltip; a caller elsewhere may render its own.

import type { ReactNode, RefObject } from "react";
import type { LaunchWorkflow } from "./agentLaunch.ts";
import { openDialogFromActivation } from "./launchDialogLauncher.ts";
import { FrameTooltip, Icon } from "./Icon.tsx";
import { startIcons } from "./startLaunchIcons.ts";

export type StartTrigger = {
  readonly workflow: LaunchWorkflow;
  // The action's words, such as "Start execution".
  readonly label: string;
  readonly launcher: RefObject<HTMLButtonElement | null>;
  readonly note: string | undefined;
  readonly noteId: string;
  // The ids of what describes the action.
  readonly described: string | undefined;
  readonly unavailable: boolean;
  readonly openDialog: () => void;
};

export type StartTriggerRender = (trigger: StartTrigger) => ReactNode;

export function CardStartTrigger({
  workflow,
  label,
  launcher,
  note,
  noteId,
  described,
  unavailable,
  openDialog,
}: StartTrigger) {
  return (
    <p className="start-launch-action">
      <span className="tooltip-control tooltip-start">
        <button
          ref={launcher}
          type="button"
          className={
            note !== undefined
              ? "start-launch-button start-launch-noted"
              : "start-launch-button"
          }
          aria-haspopup="dialog"
          aria-describedby={described}
          disabled={unavailable}
          {...openDialogFromActivation(openDialog, unavailable)}
        >
          <Icon icon={startIcons[workflow]} />
          {label}
        </button>
        {note !== undefined && <FrameTooltip id={noteId}>{note}</FrameTooltip>}
      </span>
    </p>
  );
}
