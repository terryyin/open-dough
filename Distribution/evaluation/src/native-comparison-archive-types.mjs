// @ts-check
// The retained archive and its assessment provenance are separate facts.

/** @typedef {import("./native-comparison-archive-assessment.mjs").BaselineAssessmentInput} BaselineAssessmentInput */
/** @typedef {import("./native-comparison-archive-assessment.mjs").BaselineAssessment} BaselineAssessment */

/**
 * @typedef {BaselineAssessmentInput & {
 *   schema: "native-comparison-baseline/v1",
 *   capture: {
 *     complete: boolean, observedAt: string, exportedAt: string,
 *     recordHash: string, observationsHash: string, originalAssessment: "pass" | "fail",
 *     sourceRevision: string, attempt: string
 *   },
 *   exporter: {
 *     archiveHash: string, settingsHash: string, evidenceHash: string,
 *     usageHash: string, assessmentHash: string
 *   },
 *   payload: {revision: string, digest: string | undefined, requested: string},
 *   inputs: {path: string, sha256: string}[],
 *   projectBasis: string,
 *   conditions: {
 *     host: string, route: string, version: string, settings: string[],
 *     requestedSettings: string, loadStart: string, loadEnd: string, machine: string
 *   },
 *   usage: ReturnType<typeof import("./native-comparison-archive-usage.mjs").retainedUsage>,
 *   limits: string[],
 *   exportAssessment: Omit<BaselineAssessment, "sourceIntegrity"> & {sourceRecordHash: string}
 * }} BaselineArchive
 */

export {};
