// @ts-check
import { DoneRecordBuilder } from "./doneRecordTestData.mjs";
import { FileFollowUpBuilder } from "./followUpFileTestData.mjs";
import { FollowUpBuilder } from "./followUpTestData.mjs";
import {
  factBuilderProperties,
  freshBuilderProperties,
} from "./makeMeAccess.mjs";
import { StoryPreparationBuilder } from "./storyPreparationTestData.mjs";
import { IntentSettingsBuilder } from "./intentLocationTestData.mjs";
import { optionsDefinitionMakeMeProperties } from "./optionsDefinitionTestData.mjs";
import { ConfiguredProjectBuilder } from "./projectConfigurationTestData.mjs";
import { projectCiSettingsMakeMeProperties } from "./projectCiSettingsTestData.mjs";
import { makeMe as releaseMakeMe } from "./releaseMakeMe.mjs";
import { RepositoryBuilder } from "./repositoryTestData.mjs";
import { CheckoutWorkBuilder } from "./repositoryCheckoutWorkTestData.mjs";
import { FreshPreparationBuilder } from "./freshPreparationTestData.mjs";
import { projectRevisionMakeMeProperties } from "./projectRevisionTestData.mjs";
import { PlanSliceBuilder, SlicePlanBuilder } from "./slicePlanTestData.mjs";
import { terminalThemeSettingMakeMeProperties } from "./terminalThemeSettingTestData.mjs";
import { storyReviewMakeMeProperties } from "./storyReviewMakeMe.mjs";
import { TestOptimizationCandidatesRecordBuilder } from "./testOptimizationCandidatesTestData.mjs";
import { NativeEvidenceRecordBuilder } from "./nativeEvidenceTestData.mjs";
import { PublishedIntegrationBuilder } from "./publicationTestData.mjs";
import { ciMakeMeProperties } from "./ciMakeMe.mjs";
import { launchMakeMeProperties } from "./launchMakeMe.mjs";
import { usageMakeMeProperties } from "./usageMakeMe.mjs";
import { hostHookSettingsMakeMeProperties } from "./hostHookSettingsTestData.mjs";
import { feedbackMakeMeProperties } from "./feedbackTestData.mjs";
import { storyNoteMakeMeProperties } from "./storyNoteTestData.mjs";
import { automaticStartMessageMakeMeProperties } from "./automaticStartMessageTestData.mjs";
import { publishedReadingMakeMeProperties } from "./publishedReadingMakeMe.mjs";
import { sessionRecordMakeMeProperties } from "./sessionRecordTestData.mjs";
import { reporterRunMakeMeProperties } from "./reporterRunMakeMe.mjs";
import { nativeComparisonMakeMeProperties } from "./nativeComparisonMakeMe.mjs";
import { publicationEvidenceMakeMeProperties } from "./publicationEvidenceMakeMe.mjs";
import { WorkspaceBuilder } from "./workspaceTestData.mjs";
import { StoryResultTreeBuilder } from "./storyResultTreeTestData.mjs";

/** @typedef {import("./publishedReadingMakeMe.mjs").BacklogEntry} BacklogEntry */
/** @typedef {import("../../../dashboard/test-support/publishedFiles.ts").PublishedRevision} PublishedRevision */
/** @typedef {Parameters<typeof import("../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs").publishExecutionIncrement>[0]} IncrementPublication */
/** @typedef {Record<keyof Pick<IncrementPublication, "branch" | "previouslyPublishedBase" | "targetRef">, string>} IncrementPublicationFacts */
/** @typedef {Parameters<typeof import("../../src/skills/dough-execute-plan/scripts/publication-resume.mjs").resumeInterruptedPublication>[0]} PublicationResume */
/** @typedef {Record<keyof Pick<PublicationResume, "candidateSha" | "suffixBase">, string>} RetainedComparison */
/** @typedef {NonNullable<import("../../../dashboard/src/storyReviewLandedRun.ts").ReviewRunChoice["comparison"]>} PublishedComparison */
/** @typedef {import("./ciMakeMe.mjs").CiMakeMe} CiMakeMe */
/** @typedef {import("./launchMakeMe.mjs").LaunchMakeMe} LaunchMakeMe */
/** @typedef {import("./usageMakeMe.mjs").UsageMakeMe} UsageMakeMe */
/** @typedef {import("./feedbackTestData.mjs").FeedbackMakeMe} FeedbackMakeMe */
/** @typedef {import("./storyNoteTestData.mjs").StoryNoteMakeMe} StoryNoteMakeMe */
/** @typedef {import("./optionsDefinitionTestData.mjs").OptionsDefinitionMakeMe} OptionsDefinitionMakeMe */
/** @typedef {import("./projectCiSettingsTestData.mjs").ProjectCiSettingsMakeMe} ProjectCiSettingsMakeMe */
/** @typedef {import("./terminalThemeSettingTestData.mjs").TerminalThemeSettingMakeMe} TerminalThemeSettingMakeMe */
/** @typedef {import("./publicationTestData.mjs").PublishedIntegration} PublishedIntegration */
/**
 * @template {object} Facts
 * @typedef {import("./factBuilder.mjs").FactBuilder<Facts>} FactBuilder
 */

/**
 * @typedef {object} CoreMakeMe
 * @property {typeof releaseMakeMe.anInstallRelease} anInstallRelease
 * @property {NativeEvidenceRecordBuilder} aNativeEvidenceRecord
 * @property {RepositoryBuilder} aRepository
 * @property {CheckoutWorkBuilder} aCheckoutWork
 * @property {FreshPreparationBuilder} aFreshPreparation
 * @property {ConfiguredProjectBuilder} aConfiguredProject
 * @property {FactBuilder<PublishedRevision>} aPublishedRevision
 * @property {FactBuilder<import("../../src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs").HostedOutcomeReceipt>} aHostedOutcomeReceipt
 * @property {StoryPreparationBuilder} aStoryPreparation
 * @property {typeof releaseMakeMe.aRelease} aRelease
 * @property {typeof releaseMakeMe.aReleaseListing} aReleaseListing
 * @property {DoneRecordBuilder} aDoneRecord
 * @property {FileFollowUpBuilder} aFileFollowUp
 * @property {FollowUpBuilder} aFollowUp
 * @property {IntentSettingsBuilder} intentSettings
 * @property {TestOptimizationCandidatesRecordBuilder} aTestOptimizationCandidatesRecord
 * @property {FactBuilder<import("../../../dashboard/server/storyPublishedEvidence.ts").ReviewedStory>} aReviewedStory
 * @property {FactBuilder<import("../../../dashboard/src/storyReviewFiles.ts").ReviewedFile>} aReviewedFile
 * @property {FactBuilder<IncrementPublicationFacts>} anIncrementPublication
 * @property {PublishedIntegrationBuilder} aPublishedIntegration
 * @property {FactBuilder<RetainedComparison>} aRetainedComparison
 * @property {FactBuilder<PublishedComparison>} aPublishedComparison
 * @property {PlanSliceBuilder} aPlanSlice
 * @property {SlicePlanBuilder} aSlicePlan
 * @property {import("./hostHookSettingsTestData.mjs").HostHookSettingsMakeMe["hostHookSettings"]} hostHookSettings
 * @property {import("./hostHookSettingsTestData.mjs").HostHookSettingsMakeMe["theHostHookSettings"]} theHostHookSettings
 * @property {(root: string) => WorkspaceBuilder} theWorkspace
 * @property {StoryResultTreeBuilder} aStoryResultTree
 */

/**
 * @typedef {CoreMakeMe & import("./nativeComparisonMakeMe.mjs").NativeComparisonMakeMe
 *   & OptionsDefinitionMakeMe & ProjectCiSettingsMakeMe
 *   & TerminalThemeSettingMakeMe
 *   & import("./storyReviewMakeMe.mjs").StoryReviewMakeMe & CiMakeMe
 *   & LaunchMakeMe & UsageMakeMe & FeedbackMakeMe & StoryNoteMakeMe
 *   & import("./automaticStartMessageTestData.mjs").AutomaticStartMessageMakeMe
 *   & import("./projectRevisionTestData.mjs").ProjectRevisionMakeMe
 *   & import("./publishedReadingMakeMe.mjs").PublishedReadingMakeMe
 *   & import("./sessionRecordTestData.mjs").SessionRecordMakeMe
 *   & import("./reporterRunMakeMe.mjs").ReporterRunMakeMe
 *   & import("./publicationEvidenceMakeMe.mjs").PublicationEvidenceMakeMe} MakeMe
 */

/** @type {MakeMe} */
export const makeMe = Object.defineProperties(
  /** @type {MakeMe} */ ({}),
  // Each access supplies a fresh builder, so every case owns its state.
  {
    theWorkspace: {
      enumerable: true,
      value: (/** @type {string} */ root) => new WorkspaceBuilder(root),
    },
    aStoryResultTree: {
      enumerable: true,
      get() {
        return new StoryResultTreeBuilder();
      },
    },
    ...hostHookSettingsMakeMeProperties(),
    aNativeEvidenceRecord: {
      enumerable: true,
      get() {
        return new NativeEvidenceRecordBuilder();
      },
    },
    ...freshBuilderProperties({
      aRepository: RepositoryBuilder,
      aCheckoutWork: CheckoutWorkBuilder,
      aFreshPreparation: FreshPreparationBuilder,
      aConfiguredProject: ConfiguredProjectBuilder,
      aStoryPreparation: StoryPreparationBuilder,
      aDoneRecord: DoneRecordBuilder,
      aFileFollowUp: FileFollowUpBuilder,
      aFollowUp: FollowUpBuilder,
      intentSettings: IntentSettingsBuilder,
      aTestOptimizationCandidatesRecord:
        TestOptimizationCandidatesRecordBuilder,
      aPublishedIntegration: PublishedIntegrationBuilder,
      aPlanSlice: PlanSliceBuilder,
      aSlicePlan: SlicePlanBuilder,
    }),
    ...factBuilderProperties([
      "aPublishedRevision",
      "aHostedOutcomeReceipt",
      "aReviewedStory",
      "aReviewedFile",
      "anIncrementPublication",
      "aRetainedComparison",
      "aPublishedComparison",
    ]),
    ...Object.getOwnPropertyDescriptors(releaseMakeMe),
    ...optionsDefinitionMakeMeProperties(),
    ...projectCiSettingsMakeMeProperties(),
    ...terminalThemeSettingMakeMeProperties(),
    ...storyReviewMakeMeProperties(),
    ...ciMakeMeProperties(),
    ...launchMakeMeProperties(),
    ...usageMakeMeProperties(),
    ...feedbackMakeMeProperties(),
    ...storyNoteMakeMeProperties(),
    ...automaticStartMessageMakeMeProperties(),
    ...projectRevisionMakeMeProperties(),
    ...publishedReadingMakeMeProperties(),
    ...sessionRecordMakeMeProperties(),
    ...reporterRunMakeMeProperties(),
    ...nativeComparisonMakeMeProperties(),
    ...publicationEvidenceMakeMeProperties(),
  },
);
