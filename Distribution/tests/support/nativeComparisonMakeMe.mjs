// @ts-check
import { NativeComparisonPairBuilder } from "./nativeComparisonPairTestData.mjs";
import { NativeComparisonRecoveryObservationBuilder } from "./nativeComparisonRecoveryObservationTestData.mjs";
import { NativeComparisonRecoveryHistoryBuilder } from "./nativeComparisonRecoveryTestData.mjs";
import { NativeComparisonAttemptBuilder } from "./nativeComparisonAttemptTestData.mjs";
import { nativeComparisonBaselineMakeMeProperties } from "./nativeComparisonBaselineTestData.mjs";

/**
 * @typedef {object} NativeComparisonMakeMe
 * @property {NativeComparisonPairBuilder} aNativeComparisonPair
 * @property {NativeComparisonAttemptBuilder} aNativeComparisonAttempt
 * @property {NativeComparisonRecoveryObservationBuilder} aNativeComparisonRecoveryObservation
 * @property {NativeComparisonRecoveryHistoryBuilder} aNativeComparisonRecoveryHistory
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
    aNativeComparisonRecoveryObservation: {
      enumerable: true,
      get() {
        return new NativeComparisonRecoveryObservationBuilder();
      },
    },
    aNativeComparisonRecoveryHistory: {
      enumerable: true,
      get() {
        return new NativeComparisonRecoveryHistoryBuilder();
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
