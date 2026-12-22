import { z } from "zod";
import { isCodexCloudSession } from "./hostSession.ts";
import type { LaunchRecord } from "./launchRecord.ts";

export const hostedOutcomeSchema = z.object({
  outcome: z.enum(["succeeded", "failed"]),
  observedAt: z.iso.datetime(),
});

export const hostedOutcomeLabel = {
  succeeded: "Succeeded",
  failed: "Failed",
} satisfies Record<z.infer<typeof hostedOutcomeSchema>["outcome"], string>;

export function hostedOutcomeOf(
  record: Pick<LaunchRecord, "session" | "hostedOutcome">,
) {
  return isCodexCloudSession(record.session) ? record.hostedOutcome : undefined;
}

// A finish retains its launch even when the developer has not marked it done.
export function sessionFinishedAt(record: LaunchRecord): string | undefined {
  return record.doneAt ?? hostedOutcomeOf(record)?.observedAt;
}
