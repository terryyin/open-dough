// The overview's changes since a base revision the viewer holds
// (`./machineSessionsRevision.ts`). A viewer naming
// `sessionsChangesHeader` beside the revision it holds may be answered with
// the changes that turn that base into the current overview instead of the
// whole of it. Records are named by their session key
// (`./sessionReference.ts`): `records` gives each added or changed listing,
// `order` the current order as runs of the base's records by position, or a
// key of a record the base lacks; a record the order leaves out is removed.
// `fields` gives each other field whose value changed and `dropped` each field
// the current overview no longer has.

import { z } from "zod";
import { sessionKey, type SessionReference } from "./sessionReference.ts";

const orderPartSchema = z.union([
  z.string().min(1),
  z.tuple([z.number().int().nonnegative(), z.number().int().positive()]),
]);

export const machineSessionsChangesSchema = z.object({
  revision: z.string().min(1),
  base: z.string().min(1),
  records: z.record(z.string(), z.unknown()),
  order: z.array(orderPartSchema),
  fields: z.record(z.string(), z.unknown()),
  dropped: z.array(z.string()),
});

export type MachineSessionsChanges = z.infer<
  typeof machineSessionsChangesSchema
>;

type Keyed = { readonly session: SessionReference };

// The whole overview `changes` make of the `base` overview it names, as
// plain JSON for the reader's own overview schema to decode. A base other
// than the one the changes name cannot be reconstructed.
export function reconstructedOverview(
  base: Readonly<Record<string, unknown>> & {
    readonly revision?: string | undefined;
    readonly records: readonly Keyed[];
  },
  changes: MachineSessionsChanges,
): Record<string, unknown> | undefined {
  if (base.revision !== changes.base) return undefined;
  const records: unknown[] = [];
  for (const part of changes.order) {
    if (typeof part === "string") {
      if (!(part in changes.records)) return undefined;
      records.push(changes.records[part]);
      continue;
    }
    const [start, length] = part;
    const run = base.records.slice(start, start + length);
    if (run.length !== length) return undefined;
    for (const record of run)
      records.push(changes.records[sessionKey(record.session)] ?? record);
  }
  const dropped = new Set(changes.dropped);
  return Object.fromEntries(
    Object.entries({
      ...base,
      ...changes.fields,
      revision: changes.revision,
      records,
    }).filter(([field]) => !dropped.has(field)),
  );
}
