// Which published entry the page's selected story is, and its stage, for the
// selected story's actions (`./SelectedStoryActions.tsx`) and the branch
// Intent's CI status judges (`./intentCiTarget.ts`). A story both Taken and
// queued is Taken.

import type { PublishedWork } from "./publishedWork.ts";

export function selectedEntryOf(
  work: PublishedWork | undefined,
  identity: string | undefined,
) {
  if (work === undefined || identity === undefined) return undefined;
  const taken = work.taken.find((each) => each.identity === identity);
  if (taken !== undefined) return { stage: "taken", entry: taken } as const;
  const backlog = work.backlog.find((each) => each.identity === identity);
  if (backlog !== undefined)
    return { stage: "backlog", entry: backlog } as const;
  const record =
    work.done?.status === "catalogued"
      ? work.done.records.find((each) => each.identity === identity)
      : undefined;
  return record === undefined
    ? undefined
    : ({ stage: "done", identity, record } as const);
}
