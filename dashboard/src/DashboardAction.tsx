// One control in the Dashboard action row (`./DashboardActions.tsx`): its
// button, with the tooltip naming it lined up with the row's end, or with its
// start for the row's leading actions, so the name stays available where the
// row hides the button's label. A noted control's note joins its tooltip
// under the name; on wide pages the note is the whole tooltip, and without
// hover it shows under the control (`./dashboard-actions.css`).

import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { FrameTooltip, Icon } from "./Icon.tsx";
import { useFrameDescription } from "./protectedFrame.ts";

type Placement = {
  // Whether the control is among the row's leading actions, whose tooltip
  // lines up with the row's start.
  readonly leading?: boolean | undefined;
};

type Note = {
  // What the control's tooltip says beside its name, if anything.
  readonly note?: string | undefined;
  // The note's id, which the button's description can name.
  readonly noteId?: string | undefined;
};

export function DashboardAction({
  name,
  note,
  noteId,
  leading = false,
  children,
}: {
  readonly name: string;
  // The `frame-button` the developer presses.
  readonly children: ReactNode;
} & Placement &
  Note) {
  const control = `tooltip-control ${leading ? "tooltip-start" : "tooltip-end"} dashboard-action`;
  if (note === undefined)
    return (
      <span className={control}>
        {children}
        <FrameTooltip>{name}</FrameTooltip>
      </span>
    );
  return (
    <span className={`${control} dashboard-action-noted`}>
      {children}
      <FrameTooltip>
        <span className="dashboard-action-tooltip-name">{name}</span>
        <span id={noteId} className="dashboard-action-tooltip-note">
          {note}
        </span>
      </FrameTooltip>
    </span>
  );
}

// A Dashboard action whose button leads with its glyph and shows its name as
// the label the row may hide; `children` follow the button. A protected
// frame (`./protectedFrame.ts`) adds its reason to the button's description.
export function DashboardActionButton({
  name,
  icon,
  note,
  noteId,
  leading,
  className,
  children,
  "aria-describedby": own,
  ...button
}: {
  readonly name: string;
  readonly icon: LucideIcon;
  // Classes the button adds to the row's `frame-button`.
  readonly className?: string | undefined;
  readonly children?: ReactNode;
} & Placement &
  Note &
  Omit<ComponentProps<"button">, "type" | "className" | "aria-label">) {
  return (
    <DashboardAction name={name} note={note} noteId={noteId} leading={leading}>
      <button
        {...button}
        aria-describedby={useFrameDescription(own)}
        type="button"
        className={
          className === undefined ? "frame-button" : `frame-button ${className}`
        }
        aria-label={name}
      >
        <Icon icon={icon} />
        <span className="dashboard-action-label">{name}</span>
      </button>
      {children}
    </DashboardAction>
  );
}
