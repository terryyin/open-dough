// Which answer a sessions viewer gets from one observation
// (`./machineSessionObservation.ts`): its scoped answer, the word that the
// held revision still stands, the overview's changes since the preceding
// distinct revision when the viewer holds that revision and reads changes
// (`../src/machineSessionsChanges.ts`), or the whole answer with its gzip
// encoding shared by every viewer of that revision and history. A held read
// repeats the history of the answer it holds, so both sides of its changes
// are selected by that history (`../src/sessionHistory.ts`).

import type { MachineSessionsChanges } from "../src/machineSessionsChanges.ts";
import {
  sessionHistoryQuery,
  type SessionHistory,
} from "../src/sessionHistory.ts";
import type { SharedAnswer, SharedGzip } from "./agentLaunchResponse.ts";
import type { AnswerFragments } from "./machineSessionsFragments.ts";
import type { ObservedMachineSessions } from "./machineSessionObservation.ts";
import { scopedSessionsAnswer } from "./scopedSessionsAnswer.ts";
import type { SessionsAsk } from "./sessionsAdmission.ts";

// The changes turning the `base` overview into the `target` one, as a viewer
// naming `history` holds them.
export function overviewChanges(
  base: AnswerFragments,
  target: AnswerFragments,
  history?: SessionHistory,
): MachineSessionsChanges {
  const before = base.partsFor(history);
  const after = target.partsFor(history);
  const position = new Map(
    before.entries.map(({ key }, index) => [key, index]),
  );
  const listed = new Map(before.entries.map(({ key, json }) => [key, json]));
  const records: Record<string, unknown> = {};
  const order: MachineSessionsChanges["order"] = [];
  for (const { key, json } of after.entries) {
    if (listed.get(key) !== json) records[key] = JSON.parse(json);
    const at = position.get(key);
    const last = order.at(-1);
    if (at === undefined) order.push(key);
    else if (Array.isArray(last) && last[0] + last[1] === at) last[1] += 1;
    else order.push([at, 1]);
  }
  const fields: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(after.fields))
    if (JSON.stringify(before.fields[field]) !== JSON.stringify(value))
      fields[field] = value;
  const dropped = Object.keys(before.fields).filter(
    (field) => !(field in after.fields),
  );
  return {
    revision: target.revision,
    base: base.revision,
    records,
    order,
    fields,
    dropped,
  };
}

// The answer to `ask` from `observed`, the full ones encoded through
// `encoded`.
export function sessionsAnswer(
  ask: SessionsAsk,
  observed: ObservedMachineSessions,
  encoded: SharedGzip,
): SharedAnswer {
  const { held } = ask;
  if (ask.audience !== "overview")
    return { serialized: JSON.stringify(scopedSessionsAnswer(ask, observed)) };
  if (observed.revision === held)
    return { serialized: JSON.stringify({ revision: held, unchanged: true }) };
  const { history } = ask;
  const { preceding } = observed;
  if (ask.changes && preceding !== undefined && preceding.revision === held)
    return {
      serialized: JSON.stringify(overviewChanges(preceding, observed, history)),
    };
  const serialized = observed.serialized(history);
  const named =
    history === undefined ? "every" : sessionHistoryQuery(history).toString();
  return {
    serialized,
    gzipped: encoded.of(`${observed.revision} ${named}`, serialized),
  };
}
