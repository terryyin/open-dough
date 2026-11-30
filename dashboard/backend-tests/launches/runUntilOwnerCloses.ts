// A host run that stays open until its attempt owner closes, so a Start it
// accepted is still running while another server answers.
import { once } from "node:events";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";

export const runUntilOwnerCloses: AttemptRun = ({ controller }) =>
  once(controller.signal, "abort").then(() => ({
    kind: "failed",
    reason: "refused",
    explanation: "The test closed the attempt owner.",
  }));
