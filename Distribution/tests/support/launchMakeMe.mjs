// @ts-check
// Launch/landing MakeMe builders kept as accessors for fresh-builder semantics.
import { LaunchReviewedSessionBuilder } from "./launchReviewedSessionTestData.mjs";
import { CreationRecordBuilder } from "./launchCreationTestData.mjs";
import { LaunchRequestBuilder } from "./incomingLaunchRequestTestData.mjs";
import { ReportingAttemptBuilder } from "./launchReportingAttemptTestData.mjs";
import { AttemptObservationBuilder } from "./launchAttemptObservationTestData.mjs";
import { MachineAnswerBuilder } from "./machineAnswerTestData.mjs";
import { StartCommandBuilder } from "./startCommandTestData.mjs";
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

/** @typedef {import("./launchMachineBuilder.mjs").LaunchMachineBuilder} LaunchMachineBuilder */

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
 * @property {import("./incomingLaunchRequestTestData.mjs").LaunchRequestBuilder} aLaunchRequest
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
 * @property {import("./startCommandTestData.mjs").StartCommandBuilder} aStartCommand
 * @property {Promise<LaunchMachineBuilder>} aLaunchMachine
 */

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
    aStartCommand: fresh(() => new StartCommandBuilder()),
    aLaunchMachine: fresh(() =>
      import(new URL(`./launchMachineBuilder.mjs`, import.meta.url).href).then(
        ({ LaunchMachineBuilder }) => new LaunchMachineBuilder(),
      ),
    ),
  };
}
