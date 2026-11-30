// @ts-check
// A composed launch machine's attempts kept in the real attempt file under a machine root, where the rename adapter observes each keep.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

// Template-literal URLs keep these dashboard modules out of the native import
// closure, as in `./launchMachineBuilder.mjs`.
const { launchAttemptSchema } = await import(
  new URL(`../../../dashboard/src/launchOutcome.ts`, import.meta.url).href
);
const { machineDocumentAt } = await import(
  new URL(`../../../dashboard/server/machineHome.ts`, import.meta.url).href
);
const { leaveMachineJson, replaceMachineJson } = await import(
  new URL(`../../../dashboard/server/machineJsonStore.ts`, import.meta.url).href
);

/** @typedef {import("../../../dashboard/src/launchOutcome.ts").LaunchAttemptRecord} LaunchAttemptRecord */
/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */
/** @typedef {import("../../../dashboard/server/launchPreAcceptance.ts").LaunchMachine} LaunchMachine */

/**
 * Writes `attempts` and `records` under `root` and returns the conditional
 * keep that replaces the attempt file.
 * @param {string} root
 * @param {readonly LaunchAttemptRecord[]} attempts
 * @param {Record<string, readonly LaunchRecord[]>} records
 * @returns {LaunchMachine["attempts"]["keepAttemptIf"]}
 */
export function keepInAttemptFile(root, attempts, records) {
  const file = machineDocumentAt("launch-attempts.json", root);
  /** @type {Record<string, LaunchAttemptRecord[]>} */
  const stored = {};
  for (const attempt of attempts)
    (stored[attempt.request.source] ??= []).push(attempt);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(stored, null, 2)}\n`);
  writeFileSync(
    machineDocumentAt("agent-launches.json", root),
    JSON.stringify(records),
  );
  const store = {
    file,
    schema: z.record(z.string(), z.array(launchAttemptSchema)),
    empty: {},
  };
  return async (attempt, allow) => {
    let recorded = false;
    await replaceMachineJson(
      store,
      async (/** @type {Record<string, LaunchAttemptRecord[]>} */ kept) => {
        const document = /** @type {Record<string, LaunchAttemptRecord[]>} */ (
          kept
        );
        const allowed = await allow(Object.values(document).flat());
        if (!allowed) return leaveMachineJson;
        recorded = true;
        const next = allowed === true ? attempt : allowed;
        const list = document[next.request.source] ?? [];
        const replaced = list.some((entry) => entry.id === next.id)
          ? list.map((entry) => (entry.id === next.id ? next : entry))
          : [...list, next];
        return { ...document, [next.request.source]: replaced };
      },
    );
    return recorded;
  };
}
