// The read (and change) of one project's story review states; the
// authenticated implementation binds the local endpoint.
import { localSettingRequest } from "./localSettingRequest.ts";
import {
  storyReviewStateEndpoint,
  storyReviewStatesAnswerSchema,
  type StoryReviewMark,
  type StoryReviewStateChange,
  type StoryReviewStatesAnswer,
} from "./storyReviewState.ts";

// A project's marks as the dashboard server answered them, with the serving
// server instance and the sequence of its last saved change, so a page can
// keep the newest answer from one instance.
export class OrderedStoryReviewMarks extends Map<string, StoryReviewMark> {
  readonly serverInstance: string;
  readonly sequence: number;
  constructor({ stories, serverInstance, sequence }: StoryReviewStatesAnswer) {
    super(Object.entries(stories));
    this.serverInstance = serverInstance;
    this.sequence = sequence;
  }
}

const notRead = "The review state could not be read.";

// What a card says when a review state change could not be saved (the
// machine could not write its local records or the dashboard was not reached),
// and a rejected change's message when the dashboard gives none.
export const reviewStateNotSaved = "The review state could not be saved.";

/** Reads a project's story marks by story identity, or changes one and
 * answers with them. */
export type StoryReviewStatesReadSource = (
  project: string,
  change?: StoryReviewStateChange,
) => Promise<ReadonlyMap<string, StoryReviewMark>>;

export const authenticatedStoryReviewStatesReads: StoryReviewStatesReadSource =
  async (project, change) =>
    new OrderedStoryReviewMarks(
      storyReviewStatesAnswerSchema.parse(
        await localSettingRequest(
          `${storyReviewStateEndpoint}?id=${encodeURIComponent(project)}`,
          change,
          change === undefined ? notRead : reviewStateNotSaved,
        ),
      ),
    );
