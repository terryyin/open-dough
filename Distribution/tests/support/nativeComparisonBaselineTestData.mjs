// @ts-check
// A saved native comparison baseline (native-comparison-baseline/v1) with one
// completed, measured turn and one recorded input; completion seals its
// integrity the way the archive export does.
import { digest } from "../../evaluation/src/native-comparison-archive-evidence.mjs";
import { expectedSettings } from "../../evaluation/src/native-comparison-settings.mjs";

/**
 * @typedef {object} BaselineConditions
 * @property {string} host
 * @property {string} version
 * @property {string} route
 * @property {string} machine
 * @property {string[]} settings
 */

export class NativeComparisonBaselineBuilder {
  #case = "baseline-case";
  #revision = "a".repeat(40);
  /** @type {string | undefined} */
  #projectBasis = "project-basis";
  /** @type {BaselineConditions} */
  #conditions = {
    host: "codex",
    version: "codex-cli 1.0.0",
    route: "local",
    machine: "machine-1",
    settings: [expectedSettings("gpt-model", "high")],
  };
  /** @type {{ path: string, sha256: string }[]} */
  #inputs = [{ path: "Distribution/src/rule.md", sha256: "b".repeat(64) }];
  /** @type {Record<string, string>} */
  #observations = {
    "turn-1-status": "completed",
    "turn-1-commands": "3",
    "turn-1-seconds": "12.5",
    "preparation-seconds": "1.5",
    "total-seconds": "14.0",
  };
  /** @type {string} */
  #usage = "complete";
  /** @type {"pass" | "fail"} */
  #originalAssessment = "pass";

  /** @param {string} name */
  forCase(name) {
    this.#case = name;
    return this;
  }

  /** @param {string} revision */
  atRevision(revision) {
    this.#revision = revision;
    return this;
  }

  /** @param {string | undefined} basis */
  withProjectBasis(basis) {
    this.#projectBasis = basis;
    return this;
  }

  /** @param {Partial<BaselineConditions>} conditions */
  underConditions(conditions) {
    this.#conditions = { ...this.#conditions, ...conditions };
    return this;
  }

  /**
   * @param {string} path
   * @param {string} sha256
   */
  withInput(path, sha256) {
    this.#inputs = [...this.#inputs, { path, sha256 }];
    return this;
  }

  /** @param {"commands" | "seconds"} metric */
  withoutMeasurement(metric) {
    this.#observations = Object.fromEntries(
      Object.entries(this.#observations).filter(
        ([key]) => key !== `turn-1-${metric}`,
      ),
    );
    return this;
  }

  /** @param {string} status */
  withUsageStatus(status) {
    this.#usage = status;
    return this;
  }

  /** The capture's own assessor judged the observed task a failure. */
  originallyAssessedAsFailed() {
    this.#originalAssessment = "fail";
    return this;
  }

  please() {
    const archive = {
      schema: "native-comparison-baseline/v1",
      case: this.#case,
      payload: { revision: this.#revision },
      projectBasis: this.#projectBasis,
      conditions: {
        ...this.#conditions,
        settings: [...this.#conditions.settings],
      },
      capture: {
        complete: true,
        observedAt: "2026-01-01T00:00:00.000Z",
        originalAssessment: this.#originalAssessment,
      },
      evidence: {
        turns: [
          { number: 1, status: "completed", thread: "1", proofStatus: "none" },
        ],
      },
      inputs: this.#inputs.map((input) => ({ ...input })),
      observations: { ...this.#observations },
      usage: { status: this.#usage },
    };
    return { ...archive, integrity: digest(JSON.stringify(archive)) };
  }
}

/** @returns {PropertyDescriptorMap} */
export function nativeComparisonBaselineMakeMeProperties() {
  return {
    aNativeComparisonBaseline: {
      enumerable: true,
      get() {
        return new NativeComparisonBaselineBuilder();
      },
    },
  };
}
