// One control in the Dashboard action row (`./DashboardActions.tsx`): its
// button, with the tooltip naming it lined up with the row's end, so the
// name stays available where the row hides the button's label.

import type { ReactNode } from "react";
import { FrameTooltip } from "./Icon.tsx";

export function DashboardAction({
  name,
  children,
}: {
  readonly name: string;
  // The `frame-button` the developer presses.
  readonly children: ReactNode;
}) {
  return (
    <span className="tooltip-control tooltip-end dashboard-action">
      {children}
      <FrameTooltip>{name}</FrameTooltip>
    </span>
  );
}
