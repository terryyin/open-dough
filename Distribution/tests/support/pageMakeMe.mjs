// @ts-check
// MakeMe entry a browser (page) case can load: Node-free builders only.
// makeMe.mjs exposes, from the same definitions, the builders Node cases use.
import { storyNoteMakeMeProperties } from "./storyNoteTestData.mjs";
import { automaticStartMessageMakeMeProperties } from "./automaticStartMessageTestData.mjs";
import { ciHistoryAnswerMakeMeProperties } from "./ciHistoryAnswerTestData.mjs";
import { ciComparisonAnswerMakeMeProperties } from "./ciComparisonAnswerTestData.mjs";
import { ciProofMakeMeProperties } from "./ciProofTestData.mjs";
import { comparedStoryMakeMeProperties } from "./comparedStoryTestData.mjs";
import { comparisonViewMakeMeProperties } from "./comparisonViewTestData.mjs";
import { publishedReadingMakeMeProperties } from "./publishedReadingMakeMe.mjs";
import { RateLimitedIntentReplyBuilder } from "./rateLimitedIntentReplyTestData.mjs";
import { UnreachableAuthenticatedReadBuilder } from "./unreachableAuthenticatedReadTestData.mjs";
import { sessionRecordMakeMeProperties } from "./sessionRecordTestData.mjs";
import { storyReviewMakeMeProperties } from "./storyReviewMakeMe.mjs";
import { TestOptimizationCandidatesRecordBuilder } from "./testOptimizationCandidatesTestData.mjs";
import { DoneRecordBuilder } from "./doneRecordTestData.mjs";
import { SlicePlanBuilder } from "./slicePlanTestData.mjs";
import { DoneCatalogBuilder } from "./doneCatalogTestData.mjs";
import { FollowUpBuilder } from "./followUpTestData.mjs";
import { copyFacts } from "./factBuilder.mjs";
import { LaunchLandingBuilder } from "./launchLandingEvidenceTestData.mjs";
import { LaunchRecordBuilder } from "./launchTestData.mjs";
import { LaunchRequestBuilder } from "./incomingLaunchRequestTestData.mjs";
import { AcceptedAttemptBuilder } from "./launchAttemptTestData.mjs";
import { AttemptObservationBuilder } from "./launchAttemptObservationTestData.mjs";
import { CreationRecordBuilder } from "./launchCreationTestData.mjs";
import {
  ObservedLaunchBuilder,
  SessionStateBuilder,
} from "./launchObservationTestData.mjs";
import { MachineAnswerBuilder } from "./machineAnswerTestData.mjs";
import { IntentReadSourceBuilder } from "../../../dashboard/test-support/intentReadSourceTestData.ts";
import { runningCursorSessionsMakeMeProperties } from "./runningCursorSessionsTestData.mjs";
import { StartupRecoveryItemBuilder } from "./startupRecoveryItemTestData.mjs";
import { optionsDefinitionMakeMeProperties } from "./optionsDefinitionTestData.mjs";
import { TokenIndexAnswerBuilder } from "./usageAnswerTestData.mjs";
import { terminalThemeSettingMakeMeProperties } from "./terminalThemeSettingTestData.mjs";
import { dashboardBackupSettingMakeMeProperties } from "./dashboardBackupSettingTestData.mjs";

/**
 * @typedef {import("./storyNoteTestData.mjs").StoryNoteMakeMe &
 *   import("./automaticStartMessageTestData.mjs").AutomaticStartMessageMakeMe &
 *   import("./ciHistoryAnswerTestData.mjs").CiHistoryAnswerMakeMe &
 *   import("./ciComparisonAnswerTestData.mjs").CiComparisonAnswerMakeMe &
 *   import("./ciProofTestData.mjs").CiProofMakeMe &
 *   import("./comparedStoryTestData.mjs").ComparedStoryMakeMe &
 *   import("./comparisonViewTestData.mjs").ComparisonViewMakeMe &
 *   import("./optionsDefinitionTestData.mjs").OptionsDefinitionMakeMe &
 *   import("./publishedReadingMakeMe.mjs").PublishedReadingMakeMe &
 *   import("./terminalThemeSettingTestData.mjs").TerminalThemeSettingMakeMe &
 *   import("./dashboardBackupSettingTestData.mjs").DashboardBackupSettingMakeMe &
 *   import("./sessionRecordTestData.mjs").SessionRecordMakeMe &
 *   import("./storyReviewMakeMe.mjs").StoryReviewMakeMe & {
 *     readonly aTestOptimizationCandidatesRecord: TestOptimizationCandidatesRecordBuilder;
 *     readonly aRateLimitedIntentReply: RateLimitedIntentReplyBuilder;
 *     readonly anUnreachableAuthenticatedRead: UnreachableAuthenticatedReadBuilder;
 *     readonly aLaunchLanding: LaunchLandingBuilder;
 *     readonly aLaunchRecord: LaunchRecordBuilder;
 *     readonly aDoneCatalog: DoneCatalogBuilder;
 *     readonly aSlicePlan: SlicePlanBuilder;
 *     readonly aLaunchHostOptions: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/launchHostOptions.ts").LaunchHostOptions
 *     >;
 *     readonly aLaunchRequest: LaunchRequestBuilder;
 *     readonly anAcceptedAttempt: AcceptedAttemptBuilder;
 *     readonly anAttemptObservation: AttemptObservationBuilder;
 *     readonly aCreationRecord: CreationRecordBuilder;
 *     readonly aDoneRecord: DoneRecordBuilder;
 *     readonly aFollowUp: FollowUpBuilder;
 *     readonly aCiFollowUpCard: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/ciFollowUp.ts").CiFollowUpAnswer["cards"][number]
 *     >;
 *     readonly aSessionState: SessionStateBuilder;
 *     readonly anObservedLaunch: ObservedLaunchBuilder;
 *     readonly aMachineAnswer: MachineAnswerBuilder;
 *     readonly anIntentReadSource: IntentReadSourceBuilder;
 *     readonly aRunningCursorSessions: import("./runningCursorSessionsTestData.mjs").RunningCursorSessionsBuilder;
 *     readonly aStartupRecoveryItem: StartupRecoveryItemBuilder;
 *     readonly aTokenIndexAnswer: TokenIndexAnswerBuilder;
 *     readonly aProjectSettings: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/projectConfiguration.ts").ProjectSettings
 *     >;
 *     readonly anOpenAIConfigurationStatus: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/openAIConfiguration.ts").OpenAIConfigurationStatus
 *     >;
 *     readonly aGrokBuildConfigurationStatus: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/grokBuildConfiguration.ts").GrokBuildConfigurationStatus
 *     >;
 *     readonly aHostStatus: import("./factBuilder.mjs").FactBuilder<
 *       import("../../../dashboard/src/hostStatus.ts").HostStatus
 *     >;
 *   }} PageMakeMe
 */

/** @type {PageMakeMe} */
export const makeMe = Object.defineProperties(/** @type {PageMakeMe} */ ({}), {
  ...storyNoteMakeMeProperties(),
  ...automaticStartMessageMakeMeProperties(),
  ...ciHistoryAnswerMakeMeProperties(),
  ...ciComparisonAnswerMakeMeProperties(),
  ...ciProofMakeMeProperties(),
  ...comparedStoryMakeMeProperties(),
  ...comparisonViewMakeMeProperties(),
  ...optionsDefinitionMakeMeProperties(),
  ...publishedReadingMakeMeProperties(),
  ...terminalThemeSettingMakeMeProperties(),
  ...dashboardBackupSettingMakeMeProperties(),
  ...sessionRecordMakeMeProperties(),
  ...storyReviewMakeMeProperties(),
  aRateLimitedIntentReply: {
    enumerable: true,
    get() {
      return new RateLimitedIntentReplyBuilder();
    },
  },
  anUnreachableAuthenticatedRead: {
    enumerable: true,
    get() {
      return new UnreachableAuthenticatedReadBuilder();
    },
  },
  aTestOptimizationCandidatesRecord: {
    enumerable: true,
    get() {
      return new TestOptimizationCandidatesRecordBuilder();
    },
  },
  aSlicePlan: {
    enumerable: true,
    get() {
      return new SlicePlanBuilder();
    },
  },
  aDoneRecord: {
    enumerable: true,
    get() {
      return new DoneRecordBuilder();
    },
  },
  aDoneCatalog: {
    enumerable: true,
    get() {
      return new DoneCatalogBuilder();
    },
  },
  aFollowUp: {
    enumerable: true,
    get() {
      return new FollowUpBuilder();
    },
  },
  aCiFollowUpCard: { value: { with: copyFacts } },
  // Node-free launch record; Node-only reviewed-session examples stay on makeMe.mjs.
  aLaunchLanding: {
    get() {
      return new LaunchLandingBuilder();
    },
  },
  aLaunchRecord: {
    enumerable: true,
    get() {
      return new LaunchRecordBuilder();
    },
  },
  aLaunchHostOptions: {
    enumerable: true,
    get() {
      return { with: copyFacts };
    },
  },
  ...runningCursorSessionsMakeMeProperties(),
  aCreationRecord: {
    enumerable: true,
    get() {
      return new CreationRecordBuilder();
    },
  },
  aLaunchRequest: {
    enumerable: true,
    get() {
      return new LaunchRequestBuilder();
    },
  },
  anAcceptedAttempt: {
    enumerable: true,
    get() {
      return new AcceptedAttemptBuilder();
    },
  },
  anAttemptObservation: {
    enumerable: true,
    get() {
      return new AttemptObservationBuilder();
    },
  },
  aSessionState: {
    enumerable: true,
    get() {
      return new SessionStateBuilder();
    },
  },
  anObservedLaunch: {
    enumerable: true,
    get() {
      return new ObservedLaunchBuilder();
    },
  },
  aMachineAnswer: {
    enumerable: true,
    get() {
      return new MachineAnswerBuilder();
    },
  },
  anIntentReadSource: {
    enumerable: true,
    get() {
      return new IntentReadSourceBuilder();
    },
  },
  aStartupRecoveryItem: {
    enumerable: true,
    get() {
      return new StartupRecoveryItemBuilder();
    },
  },
  aTokenIndexAnswer: {
    enumerable: true,
    get() {
      return new TokenIndexAnswerBuilder();
    },
  },
  aProjectSettings: {
    enumerable: true,
    get() {
      return { with: copyFacts };
    },
  },
  aHostStatus: {
    enumerable: true,
    get() {
      return { with: copyFacts };
    },
  },
  anOpenAIConfigurationStatus: {
    enumerable: true,
    get() {
      return { with: copyFacts };
    },
  },
  aGrokBuildConfigurationStatus: {
    enumerable: true,
    get() {
      return { with: copyFacts };
    },
  },
});
