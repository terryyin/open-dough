// @ts-check
// The launch machine a Start or Continue spec composes, including the real attempt file the rename adapter observes.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";

// Template-literal URLs stay out of the native import closure, which blanks
// template text before matching imports. These dashboard modules are not
// identity inputs. MakeMe loads this builder only when a spec asks for a
// launch machine, so the shared module cache stays the one the server uses.
const { launchAttemptSchema } = await import(
  new URL(`../../../dashboard/src/launchOutcome.ts`, import.meta.url).href
);
const { machineDashboardDirectory, machineDocumentAt } = await import(
  new URL(`../../../dashboard/server/machineHome.ts`, import.meta.url).href
);
const { acquireWriteLock, releaseWriteLock } = await import(
  new URL(`../../../dashboard/server/machineJsonLock.ts`, import.meta.url).href
);
const { leaveMachineJson, replaceMachineJson } = await import(
  new URL(`../../../dashboard/server/machineJsonStore.ts`, import.meta.url).href
);

/** @typedef {import("../../../dashboard/src/launchOutcome.ts").LaunchAttemptRecord} LaunchAttemptRecord */
/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */
/** @typedef {import("../../../dashboard/server/launchPreAcceptance.ts").LaunchMachine} LaunchMachine */

/**
 * Composes the attempts, records, checkout and attachment folder Start and
 * Continue read; it keeps no start. Keeps run one at a time, as the file lock
 * runs them, and a keep `refusingKeeps` selects throws.
 * `contendingAt` waits on that lock before it reads the attempts again.
 * A record document that does not parse is an unreadable store.
 */
export class LaunchMachineBuilder {
  /** @type {LaunchAttemptRecord[]} */
  attempts = [];
  /** @type {Record<string, readonly LaunchRecord[]>} */
  records = {};
  /** @type {{ text: string } | undefined} */
  recordDocument;
  /** @type {string | undefined} */
  checkoutPath;
  /** @type {string | undefined} */
  attachments;
  /** @type {(attempt: LaunchAttemptRecord) => boolean} */
  refused = () => false;
  /** @type {string | undefined} */
  lock;
  /** @type {string | undefined} */
  root;

  /** @param {LaunchAttemptRecord[]} attempts */
  withAttempts(attempts) {
    this.attempts = attempts;
    return this;
  }
  /** @param {Record<string, readonly LaunchRecord[]>} byProject */
  withRecords(byProject) {
    this.records = byProject;
    return this;
  }
  /** @param {{ text: string }} document */
  withRecordDocument(document) {
    this.recordDocument = document;
    return this;
  }
  /** @param {string} folder */
  checkingOut(folder) {
    this.checkoutPath = folder;
    return this;
  }
  /** @param {string} folder */
  attachingIn(folder) {
    this.attachments = folder;
    return this;
  }
  /** @param {(attempt: LaunchAttemptRecord) => boolean} which */
  refusingKeeps(which) {
    this.refused = which;
    return this;
  }
  /** @param {string} lock */
  contendingAt(lock) {
    this.lock = lock;
    return this;
  }
  /** @param {string} root */
  rootedAt(root) {
    this.root = root;
    return this;
  }

  /** @returns {LaunchMachine} */
  please() {
    const attempts = this.attempts;
    const records = this.records;
    const recordDocument = this.recordDocument;
    const lock = this.lock;
    const root = this.root;
    const attachments = this.attachments;
    const refused = this.refused;
    const folder =
      this.checkoutPath ?? path.join(tmpdir(), "dough-absent-checkout");
    const attemptFile =
      root === undefined
        ? undefined
        : machineDocumentAt("launch-attempts.json", root);
    if (root !== undefined && attemptFile !== undefined) {
      /** @type {Record<string, LaunchAttemptRecord[]>} */
      const stored = {};
      for (const attempt of attempts)
        (stored[attempt.request.source] ??= []).push(attempt);
      mkdirSync(path.dirname(attemptFile), { recursive: true });
      writeFileSync(attemptFile, `${JSON.stringify(stored, null, 2)}\n`);
      writeFileSync(
        machineDocumentAt("agent-launches.json", root),
        JSON.stringify(records),
      );
    }
    const store =
      attemptFile === undefined
        ? undefined
        : {
            file: attemptFile,
            schema: z.record(z.string(), z.array(launchAttemptSchema)),
            empty: {},
          };
    /** @type {LaunchMachine["readableRecordsByProject"]} */
    const readable = async () => {
      if (recordDocument === undefined) return new Map(Object.entries(records));
      try {
        return new Map(
          Object.entries(
            /** @type {Record<string, readonly LaunchRecord[]>} */ (
              JSON.parse(recordDocument.text)
            ),
          ),
        );
      } catch {
        return undefined;
      }
    };
    /** @param {LaunchAttemptRecord} attempt */
    const remember = (attempt) => {
      const index = attempts.findIndex((entry) => entry.id === attempt.id);
      if (index < 0) attempts.push(attempt);
      else attempts[index] = attempt;
    };
    /** @type {LaunchMachine["attempts"]["keepAttemptIf"]} */
    const keepIf = async (attempt, allow) => {
      if (store !== undefined) {
        let recorded = false;
        await replaceMachineJson(
          store,
          async (/** @type {Record<string, LaunchAttemptRecord[]>} */ kept) => {
            const document =
              /** @type {Record<string, LaunchAttemptRecord[]>} */ (kept);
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
      }
      if (lock !== undefined) await acquireWriteLock(lock);
      try {
        const allowed = await allow(attempts.slice());
        if (!allowed) return false;
        remember(allowed === true ? attempt : allowed);
        return true;
      } finally {
        if (lock !== undefined) releaseWriteLock(lock);
      }
    };
    /** @type {Promise<unknown>} */
    let keeping = Promise.resolve();
    /**
     * @template T
     * @param {LaunchAttemptRecord} attempt
     * @param {() => Promise<T>} keep
     * @returns {Promise<T>}
     */
    const oneAtATime = (attempt, keep) => {
      const kept = keeping.then(() => {
        if (refused(attempt)) throw new Error("attempt keep refused");
        return keep();
      });
      keeping = kept.catch(() => undefined);
      return kept;
    };
    // No spec reads notes off this builder. Importing the notes module pulls
    // in a parameter property Node's strip-only loader cannot parse.
    /** @type {LaunchMachine["storyNotes"]} */
    const storyNotes = async () => ({ kind: "unreadable" });
    return {
      attempts: {
        async keptAttempts() {
          return attempts.slice();
        },
        keepAttempt(attempt) {
          return oneAtATime(attempt, async () => remember(attempt));
        },
        keepAttemptIf(attempt, allow) {
          return oneAtATime(attempt, () => keepIf(attempt, allow));
        },
        async withKeptAttempts(observe) {
          return observe(await this.keptAttempts());
        },
        async replaceAttempts() {
          return undefined;
        },
        async keptRecords(sourceId) {
          return (await readable())?.get(sourceId) ?? [];
        },
        async replaceRecords() {
          return undefined;
        },
      },
      readableRecordsByProject: readable,
      creationOf: async () => undefined,
      checkout: () => ({ path: folder, shown: folder }),
      keptStart: async () => undefined,
      storyNotes,
      get attachmentFolder() {
        return attachments ?? machineDashboardDirectory();
      },
    };
  }
}
