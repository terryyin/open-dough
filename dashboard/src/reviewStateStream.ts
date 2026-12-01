// The page's streamed story review states: while the page holds the revision
// stream (`./revisionStreamSchedule.ts`) asked for review states, each
// project's answers from the stream reach its review state
// (`./storyReviewStates.ts`), which then stops its recurring read; when the
// stream is released, the project's recurring read resumes.
import type { StoryReviewStatesEvent } from "./storyReviewState.ts";
import { OrderedStoryReviewMarks } from "./storyReviewStatesReadSource.ts";

// What the stream schedule reports.
export type ReviewStateDelivery = {
  readonly deliver: (event: StoryReviewStatesEvent) => void;
  readonly release: () => void;
};

export type ProjectReviewStream = {
  readonly answered: (marks: OrderedStoryReviewMarks) => void;
  readonly released: () => void;
};

export type ReviewStateStream = ReviewStateDelivery & {
  // Watches one project; a project already answered in this hold answers now.
  readonly watch: (project: string, watcher: ProjectReviewStream) => void;
};

export function reviewStateStream(): ReviewStateStream {
  const answeredInHold = new Map<string, OrderedStoryReviewMarks>();
  const watchers = new Map<string, Set<ProjectReviewStream>>();
  return {
    deliver: ({ projects }) => {
      for (const [project, answer] of Object.entries(projects)) {
        const marks = new OrderedStoryReviewMarks(answer);
        answeredInHold.set(project, marks);
        for (const watcher of watchers.get(project) ?? []) {
          watcher.answered(marks);
        }
      }
    },
    release: () => {
      if (answeredInHold.size === 0) return;
      const projects = [...answeredInHold.keys()];
      answeredInHold.clear();
      for (const project of projects) {
        for (const watcher of watchers.get(project) ?? []) watcher.released();
      }
    },
    watch: (project, watcher) => {
      const watching = watchers.get(project) ?? new Set();
      watchers.set(project, watching);
      watching.add(watcher);
      const answered = answeredInHold.get(project);
      if (answered !== undefined) watcher.answered(answered);
    },
  };
}
