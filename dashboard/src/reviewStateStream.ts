// The page's story review stores receive answers from local reads and saves,
// and from the held revision stream (`./revisionStreamSchedule.ts`). Each
// project stops reading when its stream answers and resumes on release.
import { OrderedStoryReviewMarks } from "./orderedStoryReviewMarks.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import type {
  StoryReviewStateChange,
  StoryReviewStatesEvent,
} from "./storyReviewState.ts";
import type { StoryReviewStatesReadSource } from "./storyReviewStatesReadSource.ts";

// What the stream schedule reports.
export type ReviewStateDelivery = {
  readonly deliver: (event: StoryReviewStatesEvent) => void;
  readonly release: () => void;
};

export type ReviewStateStream = ReviewStateDelivery & {
  // Uses the held stream's latest answer when the project is first read.
  readonly project: (
    project: string,
    read: StoryReviewStatesReadSource,
  ) => Pick<ProjectReviewState, "snapshot" | "subscribe" | "change">;
};

type ProjectReviewState = ReturnType<typeof projectReviewState>;

export function reviewStateStream(): ReviewStateStream {
  const answeredInHold = new Map<string, OrderedStoryReviewMarks>();
  const states = new Map<string, ProjectReviewState>();
  return {
    deliver: ({ projects }) => {
      for (const [project, answer] of Object.entries(projects)) {
        const marks = new OrderedStoryReviewMarks(answer);
        answeredInHold.set(project, marks);
        states.get(project)?.streamed(marks);
      }
    },
    release: () => {
      const projects = [...answeredInHold.keys()];
      answeredInHold.clear();
      for (const project of projects) {
        states.get(project)?.released();
      }
    },
    project: (project, read) => {
      const existing = states.get(project);
      if (existing !== undefined) return existing;
      const state = projectReviewState((change) => read(project, change));
      states.set(project, state);
      const answered = answeredInHold.get(project);
      if (answered !== undefined) state.streamed(answered);
      return state;
    },
  };
}

const replaces = (
  candidate: OrderedStoryReviewMarks,
  shown: OrderedStoryReviewMarks,
) =>
  candidate.serverInstance !== shown.serverInstance ||
  candidate.sequence >= shown.sequence;

function projectReviewState(
  request: (
    change?: StoryReviewStateChange,
  ) => Promise<OrderedStoryReviewMarks>,
) {
  let answer: OrderedStoryReviewMarks | undefined;
  let issued = 0;
  let shown = 0;
  let generation = 0;
  let recurring = true;
  let interval: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const show = (received: OrderedStoryReviewMarks) => {
    if (answer !== undefined && !replaces(received, answer)) return;
    answer = received;
    for (const listener of listeners) listener();
  };
  const answered = async (asked: Promise<OrderedStoryReviewMarks>) => {
    const sequence = ++issued;
    const from = generation;
    const received = await asked;
    if (from !== generation || sequence <= shown) return;
    shown = sequence;
    show(received);
  };
  const read = () => {
    void answered(request()).catch(() => undefined);
  };
  const recur = () => {
    if (recurring && listeners.size !== 0 && interval === undefined)
      interval = setInterval(read, checkIntervalMs);
  };
  const stopRecurringRead = () => {
    clearInterval(interval);
    interval = undefined;
  };
  return {
    snapshot: () => answer,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        if (recurring || answer === undefined) read();
        recur();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size !== 0) return;
        stopRecurringRead();
        generation += 1;
        answer = undefined;
      };
    },
    change: (change: StoryReviewStateChange) => answered(request(change)),
    streamed: (received: OrderedStoryReviewMarks) => {
      recurring = false;
      stopRecurringRead();
      show(received);
    },
    released: () => {
      recurring = true;
      recur();
    },
  };
}
