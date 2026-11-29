// @ts-check
// Launch/landing MakeMe builders kept as accessors for fresh-builder semantics.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { launchAttemptSchema } from "../../../dashboard/src/launchOutcome.ts";
import { machineDocumentAt } from "../../../dashboard/server/machineHome.ts";
import {
  acquireWriteLock,
  releaseWriteLock,
} from "../../../dashboard/server/machineJsonLock.ts";
import {
  leaveMachineJson,
  replaceMachineJson,
} from "../../../dashboard/server/machineJsonStore.ts";
import { LaunchReviewedSessionBuilder } from "./launchReviewedSessionTestData.mjs";
import { CreationRecordBuilder } from "./launchCreationTestData.mjs";
import { LaunchRequestBuilder } from "./launchRequestTestData.mjs";
import { ReportingAttemptBuilder } from "./launchReportingAttemptTestData.mjs";
import { AttemptObservationBuilder } from "./launchAttemptObservationTestData.mjs";
import { MachineAnswerBuilder } from "./machineAnswerTestData.mjs";
import {
  ObservedLaunchBuilder,
  SessionStateBuilder,
} from "./launchObservationTestData.mjs";
import { CompletionReportBuilder } from "./completionReportTestData.mjs";
import { CompletionSubmissionBuilder } from "./completionSubmissionTestData.mjs";
import {
  LandingContextBuilder,
  LandingReceiptBuilder,
  LandingSubmissionBuilder,
} from "./launchLandingTestData.mjs";
import {
  LandingAuthorityBuilder,
  LaunchLandingBuilder,
} from "./launchLandingEvidenceTestData.mjs";
import { hostSessionChoices } from "./hostSessionTestData.mjs";
import { ClaudeListingRowBuilder } from "./claudeListingTestData.mjs";
import { CursorCliConfigBuilder } from "./cursorCliConfigTestData.mjs";
import { runningCursorSessionsMakeMeProperties } from "./runningCursorSessionsTestData.mjs";
import { copyFacts } from "./factBuilder.mjs";

/** @typedef {import("../../../dashboard/server/startStore.ts").StartRecord} StartRecord */
/** @typedef {import("../../../dashboard/src/hostStatus.ts").HostStatus} HostStatus */
/**
 * @template {object} Facts
 * @typedef {import("./factBuilder.mjs").FactBuilder<Facts>} FactBuilder
 */

/**
 * Launch/landing builders exposed on MakeMe (fresh on each access).
 *
 * @typedef {object} LaunchMakeMe
 * @property {FactBuilder<StartRecord>} aStartRecord
 * @property {import("./launchReviewedSessionTestData.mjs").LaunchReviewedSessionBuilder} aLaunchRecord
 * @property {import("./launchRequestTestData.mjs").LaunchRequestBuilder} aLaunchRequest
 * @property {import("./launchCreationTestData.mjs").CreationRecordBuilder} aCreationRecord
 * @property {import("./completionReportTestData.mjs").CompletionReportBuilder} aCompletionReport
 * @property {import("./completionSubmissionTestData.mjs").CompletionSubmissionBuilder} aCompletionSubmission
 * @property {import("./launchLandingTestData.mjs").LandingContextBuilder} aLandingContext
 * @property {import("./launchLandingTestData.mjs").LandingSubmissionBuilder} aLandingSubmission
 * @property {import("./launchLandingTestData.mjs").LandingReceiptBuilder} aLandingReceipt
 * @property {import("./launchLandingEvidenceTestData.mjs").LandingAuthorityBuilder} aLandingAuthority
 * @property {import("./launchLandingEvidenceTestData.mjs").LaunchLandingBuilder} aLaunchLanding
 * @property {typeof hostSessionChoices} aHostSession
 * @property {import("./claudeListingTestData.mjs").ClaudeListingRowBuilder} aClaudeListingRow
 * @property {FactBuilder<HostStatus>} aHostStatus
 * @property {import("./runningCursorSessionsTestData.mjs").RunningCursorSessionsBuilder} aRunningCursorSessions
 * @property {import("./cursorCliConfigTestData.mjs").CursorCliConfigBuilder} aCursorCliConfig
 * @property {import("./launchObservationTestData.mjs").SessionStateBuilder} aSessionState
 * @property {import("./launchObservationTestData.mjs").ObservedLaunchBuilder} anObservedLaunch
 * @property {import("./launchReportingAttemptTestData.mjs").ReportingAttemptBuilder} anAcceptedAttempt
 * @property {import("./launchAttemptObservationTestData.mjs").AttemptObservationBuilder} anAttemptObservation
 * @property {import("./machineAnswerTestData.mjs").MachineAnswerBuilder} aMachineAnswer
 * @property {LaunchMachineBuilder} aLaunchMachine
 */

/** @typedef {import("../../../dashboard/src/launchOutcome.ts").LaunchAttemptRecord} LaunchAttemptRecord */
/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */
/** @typedef {import("../../../dashboard/server/launchPreAcceptance.ts").LaunchMachine} LaunchMachine */

/**
 * Composes the attempts, records, and checkout Continue reads.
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
    return {
      attempts: {
        async keptAttempts() {
          return attempts.slice();
        },
        keepAttempt(attempt) {
          remember(attempt);
          return Promise.resolve();
        },
        async keepAttemptIf(attempt, allow) {
          if (store !== undefined) {
            let recorded = false;
            await replaceMachineJson(store, async (kept) => {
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
            });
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
    };
  }
}

/** @param {() => unknown} create */
function fresh(create) {
  return { enumerable: true, get: create };
}

/** @returns {PropertyDescriptorMap} */
export function launchMakeMeProperties() {
  return {
    aStartRecord: fresh(() => ({ with: copyFacts })),
    aLaunchRecord: fresh(() => new LaunchReviewedSessionBuilder()),
    aLaunchRequest: fresh(() => new LaunchRequestBuilder()),
    aCreationRecord: fresh(() => new CreationRecordBuilder()),
    aCompletionReport: fresh(() => new CompletionReportBuilder()),
    aCompletionSubmission: fresh(() => new CompletionSubmissionBuilder()),
    aLandingContext: fresh(() => new LandingContextBuilder()),
    aLandingSubmission: fresh(() => new LandingSubmissionBuilder()),
    aLandingReceipt: fresh(() => new LandingReceiptBuilder()),
    aLandingAuthority: fresh(() => new LandingAuthorityBuilder()),
    aLaunchLanding: fresh(() => new LaunchLandingBuilder()),
    aHostSession: fresh(() => hostSessionChoices),
    aClaudeListingRow: fresh(() => new ClaudeListingRowBuilder()),
    aHostStatus: fresh(() => ({ with: copyFacts })),
    ...runningCursorSessionsMakeMeProperties(),
    aCursorCliConfig: fresh(() => new CursorCliConfigBuilder()),
    aSessionState: fresh(() => new SessionStateBuilder()),
    anObservedLaunch: fresh(() => new ObservedLaunchBuilder()),
    anAcceptedAttempt: fresh(() => new ReportingAttemptBuilder()),
    anAttemptObservation: fresh(() => new AttemptObservationBuilder()),
    aMachineAnswer: fresh(() => new MachineAnswerBuilder()),
    aLaunchMachine: fresh(() => new LaunchMachineBuilder()),
  };
}
