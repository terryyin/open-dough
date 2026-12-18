import { createContext, useContext, useState, type ReactNode } from "react";
import type { PublishedWork, WorkEntry } from "./publishedWork.ts";

type Draft = {
  readonly baseRevision: string;
  readonly baseText: string;
  readonly order: readonly string[];
  readonly incoming: boolean;
};

type BacklogEdit = {
  readonly entries: readonly WorkEntry[];
  readonly incoming: boolean;
  readonly move: (from: number, to: number) => void;
  readonly cancel: (() => void) | undefined;
};

const Editing = createContext<BacklogEdit | undefined>(undefined);

export function useBacklogEdit() {
  return useContext(Editing);
}

// Keep only the chosen order. A refresh still supplies every card and its
// facts, including which stories are now Taken.
function displayedEntries(work: PublishedWork, draft: Draft | undefined) {
  if (!draft) return work.backlog;
  const byIdentity = new Map(
    work.backlog.map((entry) => [entry.identity, entry]),
  );
  const entries: WorkEntry[] = [];
  for (const id of draft.order) {
    const entry = byIdentity.get(id);
    if (entry) entries.push(entry);
    byIdentity.delete(id);
  }
  return [...entries, ...byIdentity.values()];
}

export function BacklogEditor({
  work,
  children,
}: {
  readonly work: PublishedWork | undefined;
  readonly children: ReactNode;
}) {
  const [drafts, setDrafts] = useState<ReadonlyMap<string, Draft>>(new Map());
  if (!work) return <Editing value={undefined}>{children}</Editing>;

  const project = work.source.id;
  const draft = drafts.get(project);
  const entries = displayedEntries(work, draft);
  function keep(next: Draft | undefined) {
    setDrafts((previous) => {
      // Ignore a late drop from an earlier rendering of the draft.
      if (previous.get(project) !== draft) return previous;
      const updated = new Map(previous);
      if (next) updated.set(project, next);
      else updated.delete(project);
      return updated;
    });
  }

  // Remember a collision even if a subsequent observation reverts the file.
  if (draft && !draft.incoming && draft.baseText !== work.backlogText) {
    keep({ ...draft, incoming: true });
  }

  const edit: BacklogEdit = {
    entries,
    incoming: draft?.incoming ?? false,
    move(from, to) {
      if (draft?.incoming) return;
      if (from === to || !entries[from] || !entries[to]) return;
      const order = entries.map((entry) => entry.identity);
      order.splice(from, 1);
      order.splice(to, 0, entries[from].identity);
      keep(
        order.every((id, index) => id === work.backlog[index]?.identity)
          ? undefined
          : {
              baseRevision: draft?.baseRevision ?? work.revision,
              baseText: draft?.baseText ?? work.backlogText,
              order,
              incoming: false,
            },
      );
    },
    cancel:
      draft &&
      (() => {
        keep(undefined);
      }),
  };
  return <Editing value={edit}>{children}</Editing>;
}

export function BacklogEditActions() {
  const edit = useBacklogEdit();
  if (!edit?.cancel) return null;
  return (
    <div className="backlog-edit-actions">
      <span role="status">
        {edit.incoming ? "Edited · Incoming changes" : "Edited"}
      </span>
      <button type="button" className="frame-button" onClick={edit.cancel}>
        Cancel
      </button>
    </div>
  );
}
