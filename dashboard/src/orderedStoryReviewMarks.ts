import type {
  StoryReviewMark,
  StoryReviewStatesAnswer,
} from "./storyReviewState.ts";

// A project's marks, with the serving instance and its latest saved change.
export class OrderedStoryReviewMarks extends Map<string, StoryReviewMark> {
  readonly serverInstance: string;
  readonly sequence: number;

  constructor({ stories, serverInstance, sequence }: StoryReviewStatesAnswer) {
    super(Object.entries(stories));
    this.serverInstance = serverInstance;
    this.sequence = sequence;
  }
}
