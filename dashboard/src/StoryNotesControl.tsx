// A story's notes open over its current page, without replacing a terminal or
// review. Its control and open dialog subscribe to the same project answer.
import { NotebookPen } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DashboardActionButton, IconButton } from "./Icon.tsx";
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
  // In the Dashboard action row, for the selected story, the control takes the
  // row's form (`DashboardActionButton`).
  readonly inDashboardActions?: boolean;
  // The id of what says why the control is unavailable, while it is.
  readonly unavailableReason?: string | undefined;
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
  inDashboardActions = false,
  unavailableReason,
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
      {inDashboardActions ? (
        // The row says the state as its Starts say theirs, in the control's
        // note.
        <DashboardActionButton
          name={name}
          label={name}
          icon={NotebookPen}
          note={status}
          noteId={statusId}
          ref={opener}
          aria-haspopup="dialog"
          aria-describedby={
            [described, unavailableReason].filter(Boolean).join(" ") ||
            undefined
          }
          disabled={unavailableReason !== undefined}
          onClick={show}
        />
      ) : (
        <>
          <IconButton
            label={name}
            icon={NotebookPen}
            ref={opener}
            aria-haspopup="dialog"
            aria-describedby={described}
            onClick={show}
          >
            {notes.length > 0 && (
              <span className="story-notes-count" aria-hidden="true">
                {notes.length}
              </span>
            )}
          </IconButton>
          {status !== undefined && (
            <p
              id={statusId}
              className={unreadable ? "story-notes-problem" : undefined}
              role="status"
            >
              {status}
            </p>
          )}
        </>
      )}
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
