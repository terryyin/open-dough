// A launch dialog's disclosure (./launch-dialog.css): a frame disclosure that
// starts closed, its summary led by the frame's turning chevron.

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Icon } from "./Icon.tsx";
import "./frame-controls.css";

export function LaunchDisclosure({
  summary,
  children,
  onToggle,
}: {
  // What the disclosure holds and, for options, what is selected.
  readonly summary: ReactNode;
  readonly children: ReactNode;
  readonly onToggle?: (open: boolean) => void;
}) {
  return (
    <details
      className="launch-disclosure frame-disclosure"
      onToggle={(event) => {
        onToggle?.(event.currentTarget.open);
      }}
    >
      <summary>
        <Icon icon={ChevronRight} />
        {summary}
      </summary>
      {children}
    </details>
  );
}
