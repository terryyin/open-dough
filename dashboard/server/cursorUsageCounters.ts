// GraphBuild input includes cached reads and writes. Reasoning is already in
// output.
import { inclusiveUsageCounters } from "./inclusiveUsageCounters.ts";

export function cursorCounters(raw: Record<string, unknown>) {
  return inclusiveUsageCounters(raw, {
    input: "inputTokens",
    cacheRead: "cachedReadTokens",
    cacheWrite: "cacheCreationTokens",
    output: "outputTokens",
    reasoning: "reasoningTokens",
  });
}
