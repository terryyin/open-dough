// @ts-check
// The reporting context a kept launch's session reports through
// (`./launchTestData.mjs`). The launch allocates a reference when the case
// omits it and keeps any stated reference, including a malformed one.

import { LaunchOutcomeBuilder } from "./launchOutcomeTestData.mjs";

/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */
/** @typedef {NonNullable<LaunchRecord["request"]["reporting"]>} Reporting */
/**
 * A reporting context as a case states it, its reference allocated when omitted.
 * @typedef {Omit<Reporting, "reference"> & Partial<Pick<Reporting, "reference">>} StatedReporting
 */

export class LaunchReportingBuilder extends LaunchOutcomeBuilder {
  /** @type {StatedReporting | undefined} */
  #reporting;

  /**
   * The session reports its completion through this reporting context.
   * @param {StatedReporting} reporting
   */
  reportingThrough(reporting) {
    this.#reporting = reporting;
    return this;
  }

  /** @returns {Reporting | undefined} */
  reportingFacts() {
    const stated = this.#reporting;
    return (
      stated && {
        ...stated,
        reference: stated.reference ?? globalThis.crypto.randomUUID(),
      }
    );
  }
}
