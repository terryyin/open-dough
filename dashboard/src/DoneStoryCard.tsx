// One done story in Recently done, from its published done record
// (`./doneRecord.ts`): its title and identity, when it was done, and, as a
// Taken card's scan line names its developer, the agent with its portrait,
// the recorded developer's name, and the agent's host beside its mark, for
// example "Yui-chan · Terry Yin · Claude Code". A record naming no agent shows
// none. Until its record is read, the card holds its place in the list under
// the identity and completion time the done catalog names, saying the record
// is being read, or why it was not. It is a story fact, published for every
// machine. Inside it, read or not, are the marked-done sessions this machine
// keeps for the story and its follow-ups, newest first, then the published
// sessions no retained one reports to, each on the completed session card
// (`./CompletedSessionCard.tsx`); a machine that keeps none shows none. The
// card holds the keyboard when the last of them is deleted
// (`deletedEntryHome`).
// Empty-area clicks toggle the page's selected story
// (`./pageStorySelection.tsx`); nested controls keep their own behavior.
// Its Story actions hold its Partially reviewed fact, from the identity the
// done catalog names whether or not its record is read
// (`./StoryReviewStateAction.tsx`). The whole-story review control and Follow
// up are the toolbar's. A session entry keeps its own Follow up.

import { useId, type ComponentProps, type ReactNode } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import { RecordedAgent } from "./AgentPortrait.tsx";
import { RecordedHost } from "./AssignmentRecords.tsx";
import type { DoneStory } from "./doneRecord.ts";
import { HumanName } from "./HumanCredit.tsx";
import { Moment } from "./Moment.tsx";
import { doneStoryMarks } from "./pageEntries.ts";
import { toggleOnEmptyArea } from "./pageStorySelection.tsx";
import { CompletedSessionCard } from "./CompletedSessionCard.tsx";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import { sessionKey } from "./sessionReference.ts";
import "./agent-assignment.css";
import "./agent-launch.css";

export function DoneStoryCard({
  identity,
  completedAt,
  story,
  said,
  sessions,
  followUps,
  selected,
  onSelect,
  publishedOf,
  publishedOnly,
  ciFollowUp,
  reviewState,
  ...card
}: Omit<ComponentProps<typeof CompletedSessionCard>, "session" | "story"> & {
  // The story and when it was done, as its done catalog names it.
  readonly identity: string;
  readonly completedAt: string;
  // What its record says, once read.
  readonly story: DoneStory | undefined;
  // Why the record's facts are not shown yet, until they are.
  readonly said: { readonly words: string; readonly gap: boolean } | undefined;
  // This machine's own sessions for the story, oldest first.
  readonly sessions: readonly LaunchWithState[];
  // Ad hoc follow-ups of this story, oldest first.
  readonly followUps: readonly LaunchWithState[];
  readonly selected: boolean;
  readonly onSelect: (identity: string) => void;
  // The published record each retained session reports to, when read.
  readonly publishedOf: (
    record: LaunchWithState,
  ) => PublishedSessionRecord | undefined;
  // Published sessions no retained session reports to.
  readonly publishedOnly: readonly PublishedSessionRecord[];
  readonly ciFollowUp?: ReactNode;
  // The story's review state and its action.
  readonly reviewState?: ReactNode;
}) {
  const heading = useId();
  const title = story?.title ?? identity;
  const { developer, agent, host } = story ?? {};
  const facts = [
    ...(agent === undefined
      ? []
      : [
          {
            key: "agent",
            fact: (
              <RecordedAgent agent={agent} className="owner-fact owner-agent" />
            ),
          },
        ]),
    ...(developer === undefined
      ? []
      : [{ key: "developer", fact: <HumanName name={developer} /> }]),
    ...(agent === undefined || host === undefined
      ? []
      : [{ key: "host", fact: <RecordedHost host={host} /> }]),
  ];
  // Own sessions and story follow-ups, oldest first; listed newest first.
  const nested = [...sessions, ...followUps].toSorted(
    (one, other) => Date.parse(one.launchedAt) - Date.parse(other.launchedAt),
  );
  return (
    <article
      className={["done-story", selected && "story-card-selected"]
        .filter(Boolean)
        .join(" ")}
      aria-labelledby={heading}
      aria-busy={said !== undefined && !said.gap}
      onClick={toggleOnEmptyArea(() => {
        onSelect(identity);
      })}
      {...doneStoryMarks(identity)}
    >
      <h3 id={heading}>{title}</h3>
      {story !== undefined && <p className="record-identity">{identity}</p>}
      <p>
        Done <Moment at={new Date(completedAt)} />
      </p>
      {said !== undefined && (
        <p className={said.gap ? "assignment-gap" : "quiet"}>{said.words}</p>
      )}
      {facts.length > 0 && (
        <p className="story-card-owner">
          <span className="owner-line">
            {facts.map(({ key, fact }, index) => (
              <span key={key}>
                {index > 0 && " · "}
                {fact}
              </span>
            ))}
          </span>
        </p>
      )}
      {ciFollowUp}
      {nested.length > 0 && (
        <ol className="done-story-sessions" aria-label="Sessions">
          {nested.toReversed().map((record) => (
            <li key={sessionKey(record.session)}>
              <CompletedSessionCard
                session={{ retained: record, published: publishedOf(record) }}
                story={identity}
                {...card}
              />
            </li>
          ))}
        </ol>
      )}
      {publishedOnly.length > 0 && (
        <ol className="done-story-sessions" aria-label="Published sessions">
          {publishedOnly.map((published) => (
            <li key={published.sessionId}>
              <CompletedSessionCard
                session={{ published }}
                story={identity}
                {...card}
              />
            </li>
          ))}
        </ol>
      )}
      <div
        className="story-card-action-group story-card-quiet-actions"
        role="group"
        aria-label="Story actions"
      >
        {reviewState}
      </div>
    </article>
  );
}
