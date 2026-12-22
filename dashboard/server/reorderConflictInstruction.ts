// What a session handed a backlog reorder conflict is told to do, composed
// from the conflict alone. It travels in the first input
// (`./unattachedInput.ts`), so a project on an older installation follows the
// same rule.
//
// A move is one story and the stories it passed, because comparing pairs
// alone would let a story moved first on one side answer a smaller move of
// the same story on the other, which only the developer may decide.

import type { ReorderConflict } from "../src/reorderConflictRequest.ts";

export const reorderConflictInstruction = ({
  baseRevision,
  identities,
  incoming,
}: ReorderConflict): string =>
  `Resolve this backlog reorder conflict.

A developer drafted a new order for the queued stories on the dashboard's Board. The order on origin had changed meanwhile, and saving could not combine the two.

- Base revision, where the draft started: ${baseRevision}
- Incoming revision, where saving met the conflict: ${incoming}
- Drafted order, first to last:
${identities.map((identity, index) => `  ${String(index + 1)}. ${identity}`).join("\n")}

Fetch trunk. Starting from the Backlog list at the base revision, work out each side's moves: the draft's moves give the drafted order, and origin's moves give the order on fetched trunk. A move is one story and the stories it passed. Use the fewest moves that explain the change; when two readings are equal, take the story that moved up. From A, B, C, the order B, A, C means that B moved above A.

Compare only stories queued both at the base revision and on fetched trunk. Stories added, taken, finished or removed since then stay as trunk has them. Drop a drafted move of a story that is no longer queued.

Publish on your own only an order that keeps every move of the draft and every move of origin, and keeps each unfinished prerequisite before its dependent. Start from trunk's order and change only what the drafted moves need. Place the stories with the installed dough-product-backlog skill on freshly fetched trunk. Fetch again right before publishing, and if trunk's order changed, work the order out again. Change no other backlog entry.

Ask when both sides moved the same story to different places, or when no order meets that rule for another reason. C just above B on one side and C first on the other are different places, even though C is above B in both. Publish nothing yet. Name the disputed stories and where each side put them, propose an order, and wait for the developer's answer in this session. Then publish the order they chose. This task stays Taken until that order is published.

When nothing is disputed and no drafted move is left to make, publish no order and say so.

Then complete this task through dough-story-wrap-up without asking for confirmation. This message authorizes publishing that order and completing the task. If you cannot publish or finish, leave the task Taken and say what stopped you.`;
