import type { ReactNode } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { GripVertical } from "lucide-react";
import { useBacklogEdit } from "./BacklogEditor.tsx";
import type { WorkEntry } from "./publishedWork.ts";
import { storyReasonIds } from "./storyReasons.ts";
import "./sortable-backlog.css";

type RenderCard = (
  entry: WorkEntry,
  index: number,
  handle: ReactNode,
) => ReactNode;

function SortableStory({
  entry,
  index,
  card,
  starting,
}: {
  readonly entry: WorkEntry;
  readonly index: number;
  readonly card: RenderCard;
  readonly starting: boolean;
}) {
  const edit = useBacklogEdit();
  const disabled = starting || Boolean(edit?.incoming);
  const { ref, handleRef } = useSortable({
    id: entry.identity,
    index,
    disabled,
  });
  const handle = (
    <button
      type="button"
      ref={handleRef}
      className="backlog-handle"
      disabled={disabled}
      aria-describedby={
        starting ? storyReasonIds(entry.identity).status : undefined
      }
      aria-label={`Reorder ${entry.title}`}
    >
      <GripVertical aria-hidden="true" size={20} />
    </button>
  );
  return <li ref={ref}>{card(entry, index, handle)}</li>;
}

export function SortableBacklog({
  card,
  starting,
}: {
  readonly card: RenderCard;
  readonly starting: (identity: string) => boolean;
}) {
  const edit = useBacklogEdit();
  if (!edit) throw new Error("Backlog cards need a BacklogEditor.");
  return (
    <DragDropProvider
      onDragEnd={({ operation, canceled }) => {
        const { source } = operation;
        if (
          !canceled &&
          !edit.incoming &&
          isSortable(source) &&
          edit.entries[source.initialIndex]?.identity === source.id &&
          !starting(source.id)
        )
          edit.move(source.initialIndex, source.index);
      }}
    >
      <ol className="story-cards">
        {edit.entries.map((entry, index) => (
          <SortableStory
            key={entry.identity}
            entry={entry}
            index={index}
            card={card}
            starting={starting(entry.identity)}
          />
        ))}
      </ol>
    </DragDropProvider>
  );
}
