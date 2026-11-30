// One control in the Dashboard action row (`./DashboardActions.tsx`): its
// button, with the tooltip naming it lined up with the row's end, so the
// name stays available where the row hides the button's label.

import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { FrameTooltip, Icon } from "./Icon.tsx";
import { useFrameDescription } from "./protectedFrame.ts";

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

// A Dashboard action whose button leads with its glyph and shows its name as
// the label the row may hide; `children` follow the button. A protected
// frame (`./protectedFrame.ts`) adds its reason to the button's description.
export function DashboardActionButton({
  name,
  icon,
  children,
  "aria-describedby": own,
  ...button
}: {
  readonly name: string;
  readonly icon: LucideIcon;
  readonly children?: ReactNode;
} & Omit<ComponentProps<"button">, "type" | "className" | "aria-label">) {
  return (
    <DashboardAction name={name}>
      <button
        {...button}
        aria-describedby={useFrameDescription(own)}
        type="button"
        className="frame-button"
        aria-label={name}
      >
        <Icon icon={icon} />
        <span className="dashboard-action-label">{name}</span>
      </button>
      {children}
    </DashboardAction>
  );
}
