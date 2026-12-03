// This machine's story review states (`../src/storyReviewState.ts`), kept by
// project id and story identity in
// `~/.open-dough/dashboard/story-review-states.json`, resolved through
// `HOME`: an entry's `reviewedAt` is when the story was marked reviewed, its
// `sessions` the explicit marks of single sessions, and no entry means none.
// A missing or unreadable file reads as every story unreviewed. The file is
// read, replaced atomically, and moved aside when unreadable as
// `./machineJsonStore.ts` describes.

import type { IncomingMessage } from "node:http";
import { z } from "zod";
import {
  storyReviewMarkSchema,
  storyReviewStateChangeSchema,
  type StoryReviewMark,
  type StoryReviewStateChange,
  type SavedStoryReviewStates,
  type StoryReviewStatesAnswer,
  type StoryReviewStatesEvent,
} from "../src/storyReviewState.ts";
import {
  configuredProject,
  configuredProjects,
} from "./projectConfiguration.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { storyReviewStatesDocument } from "./durableDashboardDocuments.ts";
import type { ReviewStateChanges } from "./reviewStateChanges.ts";
import {
  readMachineJson,
  replaceMachineJson,
  type MachineJsonStore,
} from "./machineJsonStore.ts";

const storeSchema = z.record(
  z.string(),
  z.record(z.string(), storyReviewMarkSchema),
);

type StoredStates = z.infer<typeof storeSchema>;

const stateStore = (): MachineJsonStore<StoredStates> => ({
  file: machineDashboardPath(storyReviewStatesDocument),
  schema: storeSchema,
  empty: {},
});

const statesOf = (
  stored: StoredStates,
  project: string,
): SavedStoryReviewStates => ({ stories: stored[project] ?? {} });

// The saved states as read now, each project's answer stamped with the last
// change saved before the read began.
async function stampedStates(
  changes: ReviewStateChanges,
): Promise<(project: string) => StoryReviewStatesAnswer> {
  const stamp = changes.stamp();
  const read = await readMachineJson(stateStore());
  const stored = read.kind === "document" ? read.document : {};
  return (project) => stamp(statesOf(stored, project));
}

// Every configured project's answer, as a review stream's opening event.
export async function configuredReviewStates(
  changes: ReviewStateChanges,
): Promise<StoryReviewStatesEvent> {
  const answerOf = await stampedStates(changes);
  return {
    projects: Object.fromEntries(
      configuredProjects().map(({ id }) => [id, answerOf(id)]),
    ),
  };
}

// A story's change sets `reviewedAt` to now, or clears it, and clears its
// sessions' explicit marks; a session's change sets that session's mark.
function changedMark(
  mark: StoryReviewMark | undefined,
  { session, reviewed }: StoryReviewStateChange,
): StoryReviewMark | undefined {
  if (session === undefined)
    return reviewed ? { reviewedAt: new Date().toISOString() } : undefined;
  return {
    ...mark,
    sessions: { ...mark?.sessions, [session]: reviewed },
  };
}

// A saved change is announced through `changes`; a failed save announces
// nothing.
export async function changeReviewState(
  project: string,
  change: StoryReviewStateChange,
  changes: ReviewStateChanges,
): Promise<StoryReviewStatesAnswer> {
  let states: SavedStoryReviewStates = { stories: {} };
  await replaceMachineJson(stateStore(), (stored) => {
    const stories = stored[project] ?? {};
    const others = Object.fromEntries(
      Object.entries(stories).filter(([kept]) => kept !== change.identity),
    );
    const mark = changedMark(stories[change.identity], change);
    const next = {
      ...stored,
      [project]:
        mark === undefined ? others : { ...others, [change.identity]: mark },
    };
    states = statesOf(next, project);
    return next;
  });
  return changes.saved(project, states);
}

// One request naming a configured project: GET answers its saved marks,
// POST sets or clears one story's or session's state and answers the same.
export async function answerStoryReviewStates(
  req: IncomingMessage,
  signal: AbortSignal,
  changes: ReviewStateChanges,
): Promise<StoryReviewStatesAnswer> {
  if (req.method !== "GET" && req.method !== "POST")
    throw new RefusedRequest(405, "Only GET and POST are accepted.");
  const project = new URL(req.url ?? "", "http://local").searchParams.get("id");
  if (project === null)
    throw new RefusedRequest(
      400,
      "The review state request names one project.",
    );
  if (configuredProject(project) === undefined)
    throw new RefusedRequest(404, "The project is not configured.");
  if (req.method === "GET") return (await stampedStates(changes))(project);
  const change = storyReviewStateChangeSchema.safeParse(
    await jsonBody(req, signal),
  );
  if (!change.success)
    throw new RefusedRequest(400, "The review state request is malformed.");
  signal.throwIfAborted();
  return changeReviewState(project, change.data, changes);
}
