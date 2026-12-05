// @ts-check
import { NativeComparisonPairBuilder } from "./nativeComparisonPairTestData.mjs";
import { NativeComparisonAttemptBuilder } from "./nativeComparisonAttemptTestData.mjs";
import { nativeComparisonBaselineMakeMeProperties } from "./nativeComparisonBaselineTestData.mjs";

/**
 * @typedef {object} NativeComparisonMakeMe
 * @property {NativeComparisonPairBuilder} aNativeComparisonPair
 * @property {NativeComparisonAttemptBuilder} aNativeComparisonAttempt
 * @property {import("./nativeComparisonBaselineTestData.mjs").NativeComparisonBaselineBuilder} aNativeComparisonBaseline
 */

/** @returns {PropertyDescriptorMap} */
export function nativeComparisonMakeMeProperties() {
  return {
    ...nativeComparisonBaselineMakeMeProperties(),
    aNativeComparisonPair: {
      enumerable: true,
      get() {
        return new NativeComparisonPairBuilder();
      },
    },
    aNativeComparisonAttempt: {
      enumerable: true,
      get() {
        return new NativeComparisonAttemptBuilder();
      },
    },
  };
}
