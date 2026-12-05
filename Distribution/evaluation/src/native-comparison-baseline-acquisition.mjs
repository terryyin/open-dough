// Acquisition/report adapter around archive applicability and the existing judge.
import { finishBaselineAcquisition } from "./native-comparison-baseline-finish.mjs";
import {
  baselineAcquisitionArguments,
  prepareBaselineAcquisition,
} from "./native-comparison-baseline-prepare.mjs";

const [operation, ...values] = process.argv.slice(2);
const given = Object.fromEntries(
  baselineAcquisitionArguments.map((name, index) => [name, values[index]]),
);
const request = {
  ...given,
  requireUsage: given.requireUsage === "true",
  fresh: given.fresh === "true",
};
if (operation === "prepare") {
  const { arms } = prepareBaselineAcquisition(request);
  process.stdout.write(`${arms.join(" ")}\n`);
} else if (operation === "finish") finishBaselineAcquisition(request);
else throw new Error("unknown acquisition operation");
