// A story's notes open over its current page, without replacing a terminal or
// review. Its control, in the Dashboard action row's selected-story actions
// (protected by the story's startup frame, `./StartupFrame.tsx`), and its open
// dialog subscribe to the same project answer.
import { NotebookPen } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { StoryNotesDialog } from "./StoryNotesDialog.tsx";
import {
  storyNoteIsWaiting,
  storyNotesFor,
  storyNotesWaitingDescription,
} from "./storyNote.ts";
import {
  useProjectStoryNotes,
  useStoryNotesAnswer,
  type StoryNotesState,
} from "./storyNotes.ts";
import { storyNotesUnreadable } from "./storyNotesReadSource.ts";
import "./launch-dialog.css";
import "./story-notes.css";

type StoryNotesSubject = {
  readonly identity: string;
  readonly title: string;
};

export function StoryNotes({
  sourceId,
  ...subject
}: StoryNotesSubject & { readonly sourceId: string }) {
  const state = useProjectStoryNotes(sourceId);
  return <StoryNotesControl {...subject} state={state} />;
}

export function StoryNotesControl({
  state,
  identity,
  title,
}: StoryNotesSubject & {
  readonly state: StoryNotesState;
}) {
  const answer = useStoryNotesAnswer(state);
  const statusId = useId();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { notes, unreadable } = storyNotesFor(answer, identity);
  const waiting = notes.filter(storyNoteIsWaiting).length;
  // What the control is described by: its notes' unreadable or waiting state.
  const status = unreadable
    ? storyNotesUnreadable
    : waiting > 0
      ? storyNotesWaitingDescription(waiting)
      : undefined;
  const described = status === undefined ? undefined : statusId;
  const name = notes.length > 0 ? `Notes (${notes.length})` : "Notes";
  const show = () => {
    setOpen(true);
  };
  return (
    <>
      <DashboardActionButton
        name={name}
        icon={NotebookPen}
        note={status}
        noteId={statusId}
        ref={opener}
        aria-haspopup="dialog"
        aria-describedby={described}
        onClick={show}
      />
      {open && (
        <StoryNotesDialog
          identity={identity}
          title={title}
          notes={notes}
          unreadable={unreadable}
          onChange={state.change}
          onClose={() => {
            setOpen(false);
            opener.current?.focus();
          }}
        />
      )}
    </>
  );
}
