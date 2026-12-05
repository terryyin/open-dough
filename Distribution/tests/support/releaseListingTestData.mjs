// @ts-check

/** @typedef {import("../../src/install/open-dough-release-selection.mjs").TagRef} TagRef */

/** Build the tag refs of a remote listing from the tag and commit facts. */
export class ReleaseListingBuilder {
  /** @type {TagRef[]} */
  #refs = [];

  /**
   * @param {string} name
   * @param {string} [object]
   */
  withTag(name, object = "0".repeat(40)) {
    this.#refs.push({ ref: `refs/tags/${name}`, object });
    return this;
  }

  /**
   * @param {string} name
   * @param {{ object: string, commit: string }} facts
   */
  withAnnotatedTag(name, { object, commit }) {
    return this.withTag(name, object).withTag(`${name}^{}`, commit);
  }

  please() {
    return this.#refs.map((ref) => ({ ...ref }));
  }
}
