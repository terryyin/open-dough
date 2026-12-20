import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { defaultBacklogPath } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-store.mjs";

// The files a project publishes for these session records, beside its backlog.
export const sessionRecordFiles = (
  records: readonly { readonly sessionId: string }[],
): Record<string, string> =>
  Object.fromEntries(
    records.map((record) => [
      sessionRecordPathBeside(defaultBacklogPath, record.sessionId),
      JSON.stringify(record),
    ]),
  );
