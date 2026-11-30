// A part of a story's controls that its startup on this machine protects
// (`./storyStartup.ts`): the story's card (`./StoryCard.tsx`) and the
// selected story's actions (`./SelectedStoryActions.tsx`). While a `reason`
// is given, its controls are disabled and each action is described by that
// startup status (`./protectedFrame.ts`).

import type { ReactNode } from "react";
import { ProtectedFrameReason } from "./protectedFrame.ts";
import "./agent-launch.css";

export function StartupFrame({
  reason,
  children,
}: {
  readonly reason: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <fieldset className="startup-frame" disabled={reason !== undefined}>
      <ProtectedFrameReason value={reason}>{children}</ProtectedFrameReason>
    </fieldset>
  );
}
