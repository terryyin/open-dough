// The frame's icons, icon-only controls and styled tooltip. A Lucide glyph is
// drawn at the shared icon size and stroke; Sessions may host the product mark
// instead. Either visual is hidden from assistive technology: the control
// around it carries the name. An icon-only control shows that name, and its
// shortcut where it has one, in the styled tooltip when it is hovered or holds
// keyboard focus; a labelled button can show its description there the same
// way. The tooltip is hidden from assistive technology too, so its words are
// announced once, as the control's name or as the description that refers to
// them.

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import type { LucideIcon } from "lucide-react";
import "./icon-control.css";

export function Icon({ icon: Glyph }: { readonly icon: LucideIcon }) {
  return (
    <Glyph
      className="icon"
      strokeWidth={2}
      aria-hidden="true"
      focusable="false"
    />
  );
}

// The styled tooltip of the button beside it in a `tooltip-control` group,
// shown below that button while it is hovered or holds keyboard focus. A
// button the tooltip describes names `id` in its `aria-describedby`.
export function FrameTooltip({
  id,
  children,
}: {
  readonly id?: string;
  readonly children: ReactNode;
}) {
  return (
    <span className="frame-tooltip" aria-hidden="true">
      <span id={id}>{children}</span>
    </span>
  );
}

export function IconButton({
  label,
  shortcut,
  icon,
  visual,
  align = "center",
  className,
  groupClassName,
  children,
  ...button
}: {
  // The control's accessible name, shown again in its tooltip.
  readonly label: string;
  // The keyboard shortcut the tooltip adds after the name, such as "⌘B".
  readonly shortcut?: string;
  // Lucide glyph, or omit when `visual` supplies the control's look.
  readonly icon?: LucideIcon;
  // Non-Lucide visual (Sessions' product mark) instead of a Lucide glyph.
  readonly visual?: ReactNode;
  // Which edge of the control the tooltip lines up with, so a control at
  // either end of the window keeps its tooltip inside the window.
  readonly align?: "start" | "center" | "end";
  // The button's own class, and the class of the group holding the button,
  // its tooltip, and what sits beside it.
  readonly className?: string;
  readonly groupClassName?: string;
  // What sits beside the control, such as a count.
  readonly children?: ReactNode;
  // The button itself, for a caller that returns the keyboard to it.
  readonly ref?: Ref<HTMLButtonElement>;
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "title" | "type" | "children"
>) {
  return (
    <span
      className={`tooltip-control tooltip-${align}${groupClassName ? ` ${groupClassName}` : ""}`}
    >
      <button
        type="button"
        aria-label={label}
        className={className ? `icon-button ${className}` : "icon-button"}
        {...button}
      >
        {visual ?? (icon ? <Icon icon={icon} /> : null)}
      </button>
      <FrameTooltip>{shortcut ? `${label} (${shortcut})` : label}</FrameTooltip>
      {children}
    </span>
  );
}

// A control of the Dashboard action row (`./dashboard-actions.css`): its icon
// with its label under it on wide pages, only the icon on narrow ones, where
// the tooltip names it. A note joins the tooltip under the name, and on wide
// pages it is the whole tooltip.
export function DashboardActionButton({
  name,
  label,
  icon,
  note,
  noteId,
  className,
  ...button
}: {
  // The control's accessible name, shown in its tooltip.
  readonly name: string;
  // The words under the icon on wide pages.
  readonly label: string;
  readonly icon: LucideIcon;
  readonly note?: string | undefined;
  // The id of the note, which the button's description can name.
  readonly noteId?: string;
  // Classes the button adds to the row's `frame-button`.
  readonly className?: string | undefined;
  readonly ref?: Ref<HTMLButtonElement>;
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "type" | "children" | "className"
>) {
  return (
    <span
      className={`tooltip-control tooltip-end dashboard-action${note !== undefined ? " dashboard-action-noted" : ""}`}
    >
      <button
        type="button"
        aria-label={name}
        className={className ? `frame-button ${className}` : "frame-button"}
        {...button}
      >
        <Icon icon={icon} />
        <span className="dashboard-action-label">{label}</span>
      </button>
      <FrameTooltip>
        <span className="dashboard-action-tooltip-name">{name}</span>
        {note !== undefined && (
          <span id={noteId} className="dashboard-action-tooltip-note">
            {note}
          </span>
        )}
      </FrameTooltip>
    </span>
  );
}
