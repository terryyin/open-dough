// Done history on an unfinished Backlog or Taken card: collapsed count of
// that story's retained Done sessions, expanded with each one's completed
// session card (`./CompletedSessionCard.tsx`), mounted only while expanded.
// The Board's one placement rule (`./columnSessions.ts`) gives this card those
// sessions ahead of a published done card or a Recently done entry. Expanding
// alone does not change story selection. Session navigation opens the
// disclosure to reveal a nested entry (`./sessionNavigation.ts`).

import { ChevronRight } from "lucide-react";
import { useState, type ComponentProps } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import { CompletedSessionCard } from "./CompletedSessionCard.tsx";
import { Icon } from "./Icon.tsx";
import { sessionKey } from "./sessionReference.ts";
import { storyCardDoneClass } from "./storyCardDone.ts";
import "./story-card-done.css";
import "./frame-controls.css";

type CardFacts = Omit<ComponentProps<typeof CompletedSessionCard>, "session">;

export function StoryCardDoneSessions({
  sessions,
  ...card
}: CardFacts & {
  // This story's own Done sessions, oldest first; undefined, and without a
  // count, while they are being read.
  readonly sessions: readonly LaunchWithState[] | undefined;
}) {
  const [open, setOpen] = useState(false);
  if (sessions === undefined || sessions.length === 0) return null;
  return (
    <details
      className={`frame-disclosure ${storyCardDoneClass}`}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
    >
      <summary>
        <Icon icon={ChevronRight} />
        <span>Done</span>
        <span className="story-card-done-count">{sessions.length}</span>
      </summary>
      <ol className="story-card-done-sessions" aria-label="Done history">
        {open &&
          sessions.toReversed().map((record) => (
            <li key={sessionKey(record.session)}>
              <CompletedSessionCard session={{ retained: record }} {...card} />
            </li>
          ))}
      </ol>
    </details>
  );
}
