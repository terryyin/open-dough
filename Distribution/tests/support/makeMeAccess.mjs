// @ts-check
// How ./makeMe.mjs registers its accesses: each read of a named access
// supplies a fresh builder, so every case owns its mutable state.
import { copyFacts } from "./factBuilder.mjs";

/**
 * Each named access constructs a fresh builder of its class.
 * @param {Record<string, new () => object>} builders
 * @returns {PropertyDescriptorMap}
 */
export function freshBuilderProperties(builders) {
  return Object.fromEntries(
    Object.entries(builders).map(([name, Builder]) => [
      name,
      { enumerable: true, get: () => new Builder() },
    ]),
  );
}

/**
 * Each named access answers exactly the facts a case states
 * (./factBuilder.mjs).
 * @param {string[]} names
 * @returns {PropertyDescriptorMap}
 */
export function factBuilderProperties(names) {
  return Object.fromEntries(
    names.map((name) => [
      name,
      { enumerable: true, get: () => ({ with: copyFacts }) },
    ]),
  );
}
