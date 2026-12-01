import { ReadProblem } from "./readProblem.ts";
import { standingLimit } from "./readingLimit.ts";

export function ciWaitOf(error: unknown): Date | undefined {
  return error instanceof ReadProblem ? error.limited?.resumesAt : undefined;
}

export function ciWaitLine(until: Date): string {
  return `Waiting for GitHub until ${(standingLimit() ?? until).toLocaleString()}.`;
}
