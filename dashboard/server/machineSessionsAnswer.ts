// Which answer a sessions viewer gets from one observation
// (`./machineSessionObservation.ts`): its scoped answer, the word that the
// held revision still stands, the overview's changes since the preceding
// distinct revision when the viewer holds that revision and reads changes
// (`../src/machineSessionsChanges.ts`), or the whole answer with its gzip
// encoding shared by every viewer of that revision.

import type { MachineSessionsChanges } from "../src/machineSessionsChanges.ts";
import type { SharedAnswer, SharedGzip } from "./agentLaunchResponse.ts";
import type { AnswerFragments } from "./machineSessionsFragments.ts";
import type { ObservedMachineSessions } from "./machineSessionObservation.ts";
import { scopedSessionsAnswer } from "./scopedSessionsAnswer.ts";
import type { SessionsAsk } from "./sessionsAdmission.ts";

// The changes turning the `base` overview into the `target` one.
export function overviewChanges(
  base: AnswerFragments,
  target: AnswerFragments,
): MachineSessionsChanges {
  const before = base.parts;
  const after = target.parts;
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
  encoded: Readonly<Record<"overview" | "history", SharedGzip>>,
): SharedAnswer {
  const { audience, held } = ask;
  if (audience === "attempt" || audience === "session")
    return { serialized: JSON.stringify(scopedSessionsAnswer(ask, observed)) };
  const asked = audience === "history" ? observed.history : observed;
  if (asked.revision === held) return { serialized: asked.unchanged };
  const { preceding } = observed;
  if (
    audience === "overview" &&
    ask.changes &&
    preceding !== undefined &&
    preceding.revision === held
  )
    return {
      serialized: JSON.stringify(
        overviewChanges(preceding, observed.fragments),
      ),
    };
  return {
    serialized: asked.serialized(),
    gzipped: encoded[audience].of(asked.revision, asked.serialized),
  };
}
