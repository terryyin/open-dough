// Follow up on an entry in Recently done whose earlier conversation can no
// longer be continued (`offersFollowUp`): a Done story or a session on its
// card, or the selected Taken story. Each opens the project's
// Start session dialog, naming the entry and listing the context the server
// will send with the request (`./followUpContext.ts`). The source stays as it
// is: only a new ad hoc session is started. A Done story's file diff also
// offers Follow up for the whole file or a line
// (`./StoryAnchoredFollowUp.tsx`).

import { useState } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { DoneStory } from "./doneRecord.ts";
import {
  sessionContext,
  storyContext,
  storyName,
  takenStoryContext,
} from "./followUpContext.ts";
import type { FollowUpFile, FollowUpSource } from "./followUpRequest.ts";
import { storyFollowUpSessions } from "./followUpSessions.ts";
import { usePageSessions } from "./pageSessions.ts";
import { useCurrentPublishedSessions } from "./recentlyDoneShownLinks.ts";
import { offersFollowUp } from "./sessionAccess.ts";
import { retainedSessionReference } from "./storySessions.ts";
import { useStorySessionsHistory } from "./storySessionsHistory.ts";
import { StartSession, type AdHocLaunches } from "./StartSession.tsx";
import type { WorkEntry } from "./publishedWork.ts";

type Launching = {
  // The project's name.
  readonly project: string;
  readonly sourceId: string;
  readonly launches: AdHocLaunches;
};

type StoryLaunch = Launching & {
  readonly story: DoneStory;
  readonly launches: AdHocLaunches & Pick<MachineSessions, "records">;
  // The revision the story's done record was read at.
  readonly revision: string;
  // The sessions its card holds, oldest first.
  readonly sessions: readonly LaunchWithState[];
};

// The Start session dialog for a done story, with an optional reviewed file,
// offered once the story's sessions are read. A session published since then
// joins its candidates once its own launch is read.
export function StoryFollowUpSession({
  story,
  revision,
  project,
  sourceId,
  launches,
  file,
  autoOpen = false,
  showTrigger = true,
  onClosed,
  inDashboardActions = false,
}: StoryLaunch & {
  readonly file?: FollowUpFile;
  readonly autoOpen?: boolean;
  readonly showTrigger?: boolean;
  readonly onClosed?: () => void;
  // The selected story's toolbar names the action Follow up. A card session
  // and an anchored diff keep the entry's own name.
  readonly inDashboardActions?: boolean;
}) {
  const { presentTerminal } = usePageSessions();
  const published = useCurrentPublishedSessions(sourceId);
  const history = useStorySessionsHistory(sourceId, story.identity);
  const [offered, setOffered] = useState(false);
  if (!offered) {
    if (history.story === "reading" || history.unread.size > 0) return null;
    setOffered(true);
  }
  const candidates = storyFollowUpSessions(
    launches.records,
    published.filter(({ sessionId }) => !history.unread.has(sessionId)),
    sourceId,
    story.identity,
  );
  const source: FollowUpSource = {
    story: {
      identity: story.identity,
      revision,
      ...(file === undefined ? {} : { file }),
    },
  };
  return (
    <StartSession
      project={project}
      sourceId={sourceId}
      launches={launches}
      presentTerminal={presentTerminal}
      autoOpen={autoOpen}
      showTrigger={showTrigger}
      inDashboardActions={inDashboardActions}
      {...(onClosed === undefined ? {} : { onClosed })}
      followUp={{
        source,
        name: storyName(story),
        context: storyContext(
          story,
          [],
          file,
          candidates.some(({ retained }) => retained !== undefined),
        ),
        sessions: candidates,
      }}
    />
  );
}

export function SessionFollowUp({
  record,
  project,
  sourceId,
  launches,
}: Launching & { readonly record: LaunchWithState }) {
  const { hostOperations, presentTerminal } = usePageSessions();
  if (!offersFollowUp([record], hostOperations)) return null;
  const source: FollowUpSource = { session: retainedSessionReference(record) };
  const context = sessionContext(record);
  return (
    <StartSession
      project={project}
      sourceId={sourceId}
      launches={launches}
      presentTerminal={presentTerminal}
      followUp={{
        retained: record,
        source,
        name: context.label,
        context: { sessions: [context] },
      }}
    />
  );
}

// The selected done story's Follow up in Selected story actions, once its
// record at `revision` is read. The dialog lists attachment candidates and
// reads a retained one when its details open. A story whose session still
// opens a terminal offers none.
export function StoryFollowUp(props: StoryLaunch) {
  const { hostOperations } = usePageSessions();
  if (!offersFollowUp(props.sessions, hostOperations)) return null;
  return <StoryFollowUpSession {...props} inDashboardActions />;
}

// The selected Taken story's Follow up in the Dashboard actions
// (`./SelectedStoryActions.tsx`), which offer it once none of the story's
// retained sessions opens a terminal; the row's startup frame protects it.
export function TakenStoryFollowUp({
  story,
  revision,
  project,
  sourceId,
  launches,
}: Launching & {
  readonly story: Pick<WorkEntry, "identity" | "title">;
  readonly revision: string;
}) {
  const { presentTerminal } = usePageSessions();
  return (
    <StartSession
      project={project}
      sourceId={sourceId}
      launches={launches}
      presentTerminal={presentTerminal}
      inDashboardActions
      followUp={{
        source: {
          story: { identity: story.identity, revision, status: "taken" },
        },
        name: storyName(story),
        context: takenStoryContext(story),
      }}
    />
  );
}
