// What one answer to the page's overview read, as the boundary sent it,
// carries: the whole overview, the overview's changes since the base the page
// held (`../../src/machineSessionsChanges.ts`), or the word that the held
// revision still stands (`../../src/machineSessionsRevision.ts`). Observers of
// the page's reads ask it for the facts they wait on, whichever form came.

import type { Response } from "@playwright/test";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { machineSessionsChangesSchema } from "../../src/machineSessionsChanges.ts";
import { machineSessionsReadSchema } from "../../src/machineSessionsRevision.ts";

// The overview fields an answer carries, with the records it lists: every
// record of a whole overview, or each record the changes add or change. An
// unchanged answer, or a body that is no overview answer, carries none.
export type OverviewAnswerFacts = Partial<MachineAnswer>;

export function overviewAnswerFacts(json: unknown): OverviewAnswerFacts {
  const changes = machineSessionsChangesSchema.safeParse(json);
  if (changes.success)
    return {
      ...changes.data.fields,
      records: Object.values(changes.data.records),
    } as OverviewAnswerFacts;
  const read = machineSessionsReadSchema.safeParse(json);
  if (!read.success || "unchanged" in read.data) return {};
  return json as OverviewAnswerFacts;
}

// The facts `response` carries, or none when its body never arrived, as for a
// read the page navigated away from.
export async function overviewResponseFacts(
  response: Response,
): Promise<OverviewAnswerFacts> {
  return overviewAnswerFacts(await response.json().catch(() => undefined));
}
