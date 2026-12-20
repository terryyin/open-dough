import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { BacklogOrderResult } from "./backlogOrder.ts";
import type { publishBacklogOrder } from "./backlogOrderClient.ts";
import { checkBacklogOrder } from "./backlogOrderRecovery.ts";
import { usePublishedSnapshotRead } from "./pageReads.tsx";
import type { PublishedWork, WorkEntry } from "./publishedWork.ts";

type PendingPublication = { status: "saving" | "checking" };

type Draft = {
  readonly baseRevision: string;
  readonly baseText: string;
  readonly order: readonly string[];
  readonly publication?: BacklogOrderResult | PendingPublication;
};

type BacklogEdit = {
  readonly entries: readonly WorkEntry[];
  readonly edited: boolean;
  readonly locked: boolean;
  readonly publication: Draft["publication"];
  readonly save: (() => void) | undefined;
  readonly check: (() => void) | undefined;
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
  publish,
  children,
}: {
  readonly work: PublishedWork | undefined;
  readonly publish: typeof publishBacklogOrder;
  readonly children: ReactNode;
}) {
  const [drafts, setDrafts] = useState<ReadonlyMap<string, Draft>>(new Map());
  const readSnapshot = usePublishedSnapshotRead();
  // Two activations can reach the same handler before React updates the controls.
  const submitted = useRef(new WeakSet<Draft>());
  if (!work) return <Editing value={undefined}>{children}</Editing>;

  const { source } = work;
  const project = source.id;
  const draft = drafts.get(project);
  const entries = displayedEntries(work, draft);
  function keep(next: Draft | undefined, expected = draft) {
    setDrafts((previous) => {
      // Ignore late drops or results for a draft that has since changed.
      if (previous.get(project) !== expected) return previous;
      const updated = new Map(previous);
      if (next) updated.set(project, next);
      else updated.delete(project);
      return updated;
    });
  }

  const publication = draft?.publication;
  const accepted = publication?.status === "accepted";
  const saving = publication?.status === "saving";
  const edited = draft !== undefined && !accepted;
  // Neither a failure nor a conflict published anything, so the draft stays.
  const locked =
    publication !== undefined &&
    publication.status !== "failed" &&
    publication.status !== "conflict";
  if (draft && draft.baseText !== work.backlogText) {
    // Until the POST or its fresh check settles, the change may be our own.
    // After acceptance the first changed file replaces the held order.
    if (accepted) keep(undefined);
    else if (!locked) {
      keep({ ...draft, publication: { status: "incoming" } });
    }
  }

  function begin(current: Draft, publication: PendingPublication) {
    if (submitted.current.has(current)) return undefined;
    submitted.current.add(current);
    const pending = { ...current, publication };
    keep(pending, current);
    return pending;
  }

  async function check(current: Draft) {
    const pending = begin(current, { status: "checking" });
    if (!pending) return;
    const result = await checkBacklogOrder(readSnapshot, source, current);
    keep({ ...current, publication: result }, pending);
  }

  async function save(current: Draft) {
    const pending = begin(current, { status: "saving" });
    if (!pending) return;
    let result: BacklogOrderResult;
    try {
      result = await publish({
        source: project,
        baseRevision: current.baseRevision,
        identities: current.order,
      });
    } catch {
      // A lost response or invalid success body might still mean a push.
      return check(pending);
    }
    if (result.status === "uncertain") return check(pending);
    keep({ ...current, publication: result }, pending);
  }

  const edit: BacklogEdit = {
    entries,
    edited,
    publication,
    locked,
    check:
      draft && publication?.status === "uncertain"
        ? () => {
            void check(draft);
          }
        : undefined,
    save:
      draft && !locked
        ? () => {
            void save(draft);
          }
        : undefined,
    move(from, to) {
      if (locked) return;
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
            },
      );
    },
    cancel:
      edited && !saving
        ? () => {
            keep(undefined);
          }
        : undefined,
  };
  return <Editing value={edit}>{children}</Editing>;
}

export function BacklogEditActions() {
  const edit = useBacklogEdit();
  if (!edit?.edited) return null;
  const publication = edit.publication;
  const saving = publication?.status === "saving";
  return (
    <div className="backlog-edit-actions">
      <span role="status">
        Edited
        {saving && " · Saving…"}
        {publication?.status === "checking" && " · Checking origin…"}
        {publication?.status === "incoming" && " · Incoming changes"}
        {publication && "message" in publication && ` · ${publication.message}`}
      </span>
      {edit.check && (
        <button type="button" className="frame-button" onClick={edit.check}>
          Check origin
        </button>
      )}
      <button
        type="button"
        className="frame-button"
        disabled={!edit.save}
        onClick={edit.save}
      >
        Save
      </button>
      <button
        type="button"
        className="frame-button"
        disabled={!edit.cancel}
        onClick={edit.cancel}
      >
        Cancel
      </button>
    </div>
  );
}
