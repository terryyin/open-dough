import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  boardCaughtUp,
  canSubmit,
  displayedEntries,
  hasIncomingChange,
  type Draft,
} from "./backlogDraft.ts";
import {
  conflictResolution,
  type ConflictResolution,
  type ReorderConflictLaunches,
} from "./backlogConflictResolution.ts";
import type { BacklogOrderResult } from "./backlogOrder.ts";
import type { publishBacklogOrder } from "./backlogOrderClient.ts";
import { checkBacklogOrder } from "./backlogOrderRecovery.ts";
import { LaunchProblemText } from "./LaunchProblemAnswer.tsx";
import { usePublishedSnapshotRead } from "./pageReads.tsx";
import type { PublishedWork, WorkEntry } from "./publishedWork.ts";

type BacklogEdit = {
  readonly entries: readonly WorkEntry[];
  readonly edited: boolean;
  readonly locked: boolean;
  readonly incoming: boolean;
  readonly publication: Draft["publication"];
  readonly save: (() => void) | undefined;
  readonly check: (() => void) | undefined;
  // Offered only after a conflict.
  readonly resolution: ConflictResolution | undefined;
  readonly move: (from: number, to: number) => void;
  readonly cancel: (() => void) | undefined;
};

const Editing = createContext<BacklogEdit | undefined>(undefined);

export function useBacklogEdit() {
  return useContext(Editing);
}

export function BacklogEditor({
  work,
  launches,
  publish,
  children,
}: {
  readonly work: PublishedWork | undefined;
  readonly launches: ReorderConflictLaunches;
  readonly publish: typeof publishBacklogOrder;
  readonly children: ReactNode;
}) {
  const [drafts, setDrafts] = useState<ReadonlyMap<string, Draft>>(new Map());
  const readSnapshot = usePublishedSnapshotRead();
  // Two activations can reach the same handler before React updates the controls.
  const submitted = useRef(new WeakSet<Draft>());
  if (!work) return <Editing value={undefined}>{children}</Editing>;

  const { source, backlogText: shown } = work;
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
  const incoming = draft !== undefined && hasIncomingChange(draft, shown);
  const resolution = conflictResolution(
    launches,
    project,
    draft,
    submitted.current,
  );
  const handOver = resolution?.handOver?.kind;
  const held = resolution !== undefined && resolution.start === undefined;
  const submittable = draft !== undefined && canSubmit(draft) && !held;
  // A draft orders the stories of its own base, so moves wait while the
  // backlog differs from it.
  const locked = draft !== undefined && (!submittable || incoming);
  if (draft && accepted && boardCaughtUp(draft, shown)) keep(undefined);
  if (handOver === "taken") keep(undefined);

  function begin(current: Draft, pending: Draft) {
    if (submitted.current.has(current)) return false;
    submitted.current.add(current);
    keep(pending, current);
    return true;
  }

  async function check(current: Draft) {
    const pending: Draft = { ...current, publication: { status: "checking" } };
    if (!begin(current, pending)) return;
    const result = await checkBacklogOrder(readSnapshot, source, current);
    keep({ ...current, publication: result }, pending);
  }

  async function save(current: Draft) {
    const pending: Draft = {
      ...current,
      shownAtSave: shown,
      publication: { status: "saving" },
    };
    if (!begin(current, pending)) return;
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
    keep({ ...pending, publication: result }, pending);
  }

  const edit: BacklogEdit = {
    entries,
    edited,
    publication,
    locked,
    incoming,
    resolution,
    check:
      draft && publication?.status === "uncertain"
        ? () => {
            void check(draft);
          }
        : undefined,
    save:
      draft && submittable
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
              baseText: draft?.baseText ?? shown,
              order,
            },
      );
    },
    cancel:
      edited && !saving && handOver !== "starting"
        ? () => {
            keep(undefined);
          }
        : undefined,
  };
  return <Editing value={edit}>{children}</Editing>;
}

// A step in progress is the line's only news; otherwise it tells what the
// origin changed, what the last Save or check answered, and why the last
// hand-over created no task.
function EditStatus({ publication, resolution, incoming }: BacklogEdit) {
  const handOver = resolution?.handOver;
  if (handOver?.kind === "starting") return "Edited · Starting session…";
  if (handOver?.kind === "unsettled")
    return "Edited · A task may or may not have been created. See Startup recovery.";
  if (publication?.status === "saving") return "Edited · Saving…";
  if (publication?.status === "checking") return "Edited · Checking origin…";
  const told = [
    "Edited",
    ...(incoming ? ["Incoming changes"] : []),
    ...(publication && "message" in publication ? [publication.message] : []),
  ].join(" · ");
  if (handOver === undefined || handOver.kind === "taken") return told;
  return (
    <>
      {told} · <LaunchProblemText problem={handOver} />
    </>
  );
}

export function BacklogEditActions() {
  const edit = useBacklogEdit();
  if (!edit?.edited) return null;
  return (
    <div className="backlog-edit-actions">
      <span role="status">
        <EditStatus {...edit} />
      </span>
      {edit.check && (
        <button type="button" className="frame-button" onClick={edit.check}>
          Check origin
        </button>
      )}
      {edit.resolution && (
        <button
          type="button"
          className="frame-button"
          disabled={!edit.resolution.start}
          onClick={edit.resolution.start}
        >
          Resolve in a session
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
