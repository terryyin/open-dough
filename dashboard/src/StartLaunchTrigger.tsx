// What opens a Start's launch dialog (`./StartLaunch.tsx`), in the Dashboard
// action form: the workflow's glyph, with its name in the tooltip.

import type { RefObject } from "react";
import type { LaunchWorkflow } from "./agentLaunch.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { openDialogFromActivation } from "./launchDialogLauncher.ts";
import { startIcons } from "./startLaunchIcons.ts";

type StartTrigger = {
  readonly workflow: LaunchWorkflow;
  // The action's words, such as "Start execution".
  readonly label: string;
  readonly launcher: RefObject<HTMLButtonElement | null>;
  // The ids of what describes the action.
  readonly described: string | undefined;
  readonly unavailable: boolean;
  readonly openDialog: () => void;
};

export function DashboardStartTrigger({
  workflow,
  label,
  launcher,
  described,
  unavailable,
  openDialog,
}: StartTrigger) {
  return (
    <DashboardActionButton
      name={label}
      icon={startIcons[workflow]}
      ref={launcher}
      aria-haspopup="dialog"
      aria-describedby={described}
      disabled={unavailable}
      {...openDialogFromActivation(openDialog, unavailable)}
    />
  );
}
