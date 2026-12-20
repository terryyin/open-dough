// The read (and change) of one project's machine-local story notes; the
// authenticated implementation binds the local endpoint.
import {
  fetchLocalSetting,
  localSettingAnswer,
} from "./localSettingRequest.ts";
import {
  storyNotesEndpoint,
  storyNotesAnswerSchema,
  type StoryNotesAnswer,
  type StoryNoteChange,
} from "./storyNote.ts";

export const storyNoteNotSaved = "The note could not be saved.";
export const storyNoteNotDeleted = "The note could not be deleted.";
export const storyNotesUnreadable = "The notes could not be read.";

/** Reads a project's notes, or changes them and answers with the result. */
export type StoryNotesReadSource = (
  project: string,
  change?: StoryNoteChange,
  held?: StoryNotesAnswer,
) => Promise<StoryNotesAnswer>;

// Attach the validator only to the parsed answer. The page's setting
// remains the sole owner of which answer is current for each project.
const tags = new WeakMap<StoryNotesAnswer, string>();

export const authenticatedStoryNotesReads: StoryNotesReadSource = async (
  project,
  change,
  held,
) => {
  const etag = change === undefined && held ? tags.get(held) : undefined;
  const response = await fetchLocalSetting(
    `${storyNotesEndpoint}?id=${encodeURIComponent(project)}`,
    change,
    null,
    etag,
  );
  const tag = response.headers.get("ETag");
  if (response.status === 304 && held && tag === etag) return held;
  const failure =
    change === undefined
      ? storyNotesUnreadable
      : change.action === "delete"
        ? storyNoteNotDeleted
        : storyNoteNotSaved;
  const answer = storyNotesAnswerSchema.parse(
    await localSettingAnswer(response, failure),
  );
  if (tag && answer.kind === "notes") tags.set(answer, tag);
  return answer;
};
