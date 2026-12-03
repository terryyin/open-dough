// Receipt admission and spent allowances share one lock. Never prune this
// ledger with the bounded chart history or recover it empty.
import { z } from "zod";
import { priorBuildReferenceSchema } from "../src/ciPriorBuildReference.ts";
import { followUpRuleSchema } from "../src/ciFollowUpRule.ts";
import { keptBuildSchema } from "./landedCiObservation.ts";
import { machineDocumentAt } from "./machineHome.ts";
import { ciFollowUpDocument } from "./durableDashboardDocuments.ts";
import {
  leaveMachineJson,
  readMachineJson,
  replaceMachineJson,
  type MachineJsonStore,
  type StoreRead,
} from "./machineJsonStore.ts";
import type { LandingReference } from "./landedCiHistoryStore.ts";
import { launchLandingSchema } from "../src/launchLanding.ts";

export { followUpRule } from "../src/ciFollowUpRule.ts";
const jobSchema = z.object({
  databaseId: z.number().int().positive(),
  name: z.string().min(1),
  run_id: z.number(),
  head_sha: z.string(),
  started_at: z.string(),
  completed_at: z.string(),
  status: z.string(),
});
const sharedRepeatRequestSchema = z.object({
  repository: z.string(),
  original: keptBuildSchema,
  reference: priorBuildReferenceSchema,
  rule: followUpRuleSchema,
  requestedAt: z.string(),
  submission: z.object({
    kind: z.enum(["intent", "accepted", "refused", "uncertain"]),
    explanation: z.string().optional(),
    attempt: z
      .object({
        runId: z.union([z.string(), z.number()]),
        attemptId: z.union([z.string(), z.number()]),
        sha: z.string(),
      })
      .optional(),
  }),
  outcome: z.object({
    settled: z.boolean().optional(),
    observed: z
      .object({
        runId: z.number().optional(),
        runAttempt: z.number().optional(),
        adapterAttempt: z
          .object({
            runId: z.union([z.string(), z.number()]),
            attemptId: z.union([z.string(), z.number()]),
          })
          .optional(),
        check: z.string().optional(),
        context: z.string().optional(),
        revision: z.string(),
        workflowId: z.number().optional(),
        status: z.string().optional(),
        conclusion: z.string().nullable().optional(),
        runUrl: z.string().optional(),
        startedAt: z.string().optional(),
        completedAt: z.string().optional(),
      })
      .optional(),
    kind: z.enum(["unverified", "progress", "slow", "recovered"]),
    explanation: z.string(),
    repeat: keptBuildSchema.optional(),
  }),
});
// Untagged requests were saved before providers were explicit; their evidence
// has always named a GitHub workflow and remains a spent GitHub request.
export const githubRepeatRequestSchema = sharedRepeatRequestSchema.extend({
  provider: z.literal("github").default("github"),
  workflow: z.string(),
  workflowId: z.number(),
  originalJobs: z.array(jobSchema).min(1),
});
export const adapterRepeatRequestSchema = sharedRepeatRequestSchema.extend({
  provider: z.literal("adapter"),
  branch: z.string(),
  check: z.string().optional(),
  context: z.string().optional(),
});
export const repeatRequestSchema = z.union([
  githubRepeatRequestSchema,
  adapterRepeatRequestSchema,
]);
export type GithubRepeatRequest = z.infer<typeof githubRepeatRequestSchema>;
export type AdapterRepeatRequest = z.infer<typeof adapterRepeatRequestSchema>;
export type RepeatRequest = z.infer<typeof repeatRequestSchema>;
export type RepeatJob = z.infer<typeof jobSchema>;
const landingSchema = z.object({
  project: z.string(),
  revision: z.string(),
  target: z.string(),
  identity: z.string().optional(),
  receipts: z.array(z.string()),
  eligible: z.boolean(),
  capture: launchLandingSchema.optional(),
  assessment: z
    .object({
      original: keptBuildSchema,
      reference: priorBuildReferenceSchema,
      explanation: z.string(),
    })
    .optional(),
  request: repeatRequestSchema.optional(),
});
const followUpLedgerSchema = z.object({
  landings: z.record(z.string(), landingSchema),
});
export type FollowUpLedger = z.infer<typeof followUpLedgerSchema>;

export function parseFollowUpLedger(bytes: Buffer): FollowUpLedger {
  return followUpLedgerSchema.parse(JSON.parse(bytes.toString("utf8")));
}

// An unspent receipt remains evidence on a recovered dashboard. Its former
// collector's permission to submit a CI repeat does not carry over.
export function followUpsForRecovery(bytes: Buffer): Buffer {
  const ledger = parseFollowUpLedger(bytes);
  const landings = Object.entries(ledger.landings);
  if (!landings.some(([, landing]) => landing.eligible && !landing.request))
    return bytes;
  const recovered = Object.fromEntries(
    landings.map(([key, landing]) => [
      key,
      landing.request === undefined ? { ...landing, eligible: false } : landing,
    ]),
  );
  return Buffer.from(`${JSON.stringify({ landings: recovered }, null, 2)}\n`);
}
export type FollowUpSaved = (ledger: FollowUpLedger) => void;
export const followUpStore = (
  home?: string,
): MachineJsonStore<FollowUpLedger> => ({
  file: machineDocumentAt(ciFollowUpDocument, home),
  schema: followUpLedgerSchema,
  empty: { landings: {} },
  unreadable: "preserve" as const,
  durable: true,
});
export const followUpKey = (
  project: string,
  landing: Pick<LandingReference, "target" | "revision">,
) => JSON.stringify([project, landing.target, landing.revision]);
export const readFollowUps = (
  home?: string,
): Promise<StoreRead<FollowUpLedger>> => readMachineJson(followUpStore(home));
export function changeFollowUps(
  change: (ledger: FollowUpLedger) => FollowUpLedger | typeof leaveMachineJson,
  home?: string,
  saved?: FollowUpSaved,
): Promise<void> {
  const store = followUpStore(home);
  if (saved === undefined) return replaceMachineJson(store, change);
  let next: ReturnType<typeof change> = leaveMachineJson;
  return replaceMachineJson(
    store,
    (current) => {
      next = change(current);
      return next;
    },
    () => {
      // Enqueue the exact durable version without waiting for any readers.
      if (next !== leaveMachineJson) saved(next);
      return Promise.resolve();
    },
  );
}
