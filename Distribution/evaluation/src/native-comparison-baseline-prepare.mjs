// @ts-check
// Decides which sessions a comparison must launch. A sufficient saved
// observation stands in for the baseline session as a projected historical
// arm; otherwise both arms run fresh and the reason says why.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { baselineApplicability } from "./native-comparison-baseline-applicability.mjs";
import { projectBaseline } from "./native-comparison-baseline-projection.mjs";

/** @typedef {"baseline" | "candidate"} Arm */

/**
 * @typedef {object} BaselineAcquisitionRequest
 * @property {string} work The pair's private work directory, holding `basis`.
 * @property {string} destination The pair's retained attempt directory.
 * @property {string} source The checkout whose current assessor judges.
 * @property {string | undefined} file The supplied saved baseline, if any.
 * @property {string} caseName
 * @property {string} revision
 * @property {string} model
 * @property {string} effort
 * @property {string} version
 * @property {string} route
 * @property {string} machine
 * @property {boolean} requireUsage
 * @property {boolean} fresh
 * @property {string} executable
 */

/**
 * The request's fields in the order the acquisition command takes them.
 * @type {(keyof BaselineAcquisitionRequest)[]}
 */
export const baselineAcquisitionArguments = [
  "work",
  "destination",
  "source",
  "file",
  "caseName",
  "revision",
  "model",
  "effort",
  "version",
  "route",
  "machine",
  "requireUsage",
  "fresh",
  "executable",
];

/**
 * @typedef {object} BaselineAcquisition
 * @property {Arm[]} arms The sessions the pair runner must launch, in order.
 * @property {string} reason
 */

/**
 * Records the decision for the finish step under `work` and, when the saved
 * observation is reused, projects it as the baseline arm.
 * @param {BaselineAcquisitionRequest} request
 * @returns {BaselineAcquisition}
 */
export function prepareBaselineAcquisition(request) {
  const { work, destination, file, executable, ...conditions } = request;
  const decision = baselineApplicability(file, {
    ...conditions,
    basis: join(work, "basis"),
    temporary: join(work, "baseline-current-observations.txt"),
  });
  writeFileSync(
    join(work, "baseline-acquisition.json"),
    JSON.stringify(decision),
  );
  if (!decision.reused)
    return { arms: ["baseline", "candidate"], reason: decision.reason };
  projectBaseline(decision, work, destination, executable);
  return { arms: ["candidate"], reason: decision.reason };
}
