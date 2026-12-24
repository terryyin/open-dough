// Input includes cached reads and writes. Reasoning is already in output;
// extra reported names stay inspectable and are not additive sources.
import { emptyUsageTokens, type UsageTokens } from "./usageRecords.ts";

export type InclusiveUsageCounterNames = {
  input: string;
  cacheRead: string;
  cacheWrite: string;
  output: string;
  reasoning: string;
  extraReported?: readonly string[];
};

export function inclusiveUsageCounters(
  raw: Record<string, unknown>,
  names: InclusiveUsageCounterNames,
): {
  reported: Record<string, number>;
  tokens: UsageTokens;
  gaps: string[];
} {
  const reported: Record<string, number> = {};
  const gaps: string[] = [];
  for (const name of [
    names.input,
    names.cacheRead,
    names.cacheWrite,
    names.output,
    names.reasoning,
    ...(names.extraReported ?? []),
  ]) {
    const value = raw[name];
    if (value === undefined) continue;
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
      reported[name] = value;
    else gaps.push("invalid-token-counter");
  }
  const tokens = emptyUsageTokens();
  tokens.cacheRead = reported[names.cacheRead] ?? null;
  tokens.cacheWrite = reported[names.cacheWrite] ?? null;
  tokens.output = reported[names.output] ?? null;
  tokens.reasoningOutput = reported[names.reasoning] ?? null;
  const inclusive = reported[names.input];
  if (
    inclusive !== undefined &&
    tokens.cacheRead !== null &&
    tokens.cacheWrite !== null
  ) {
    const uncached = inclusive - tokens.cacheRead - tokens.cacheWrite;
    if (uncached >= 0) tokens.uncachedInput = uncached;
    else gaps.push("inconsistent-input-components");
  }
  if (
    tokens.reasoningOutput !== null &&
    tokens.output !== null &&
    tokens.reasoningOutput > tokens.output
  ) {
    tokens.reasoningOutput = null;
    gaps.push("inconsistent-output-subset");
  }
  return { reported, tokens, gaps };
}
