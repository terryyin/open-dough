// Codex input includes cached reads and writes. Reasoning is already in output;
// total/turn/thread/lifetime counters are deliberately not additive sources.
import { inclusiveUsageCounters } from "./inclusiveUsageCounters.ts";

export function codexCounters(raw: Record<string, unknown>) {
  return inclusiveUsageCounters(raw, {
    input: "input_tokens",
    cacheRead: "cached_input_tokens",
    cacheWrite: "cache_write_input_tokens",
    output: "output_tokens",
    reasoning: "reasoning_output_tokens",
    extraReported: ["total_tokens"],
  });
}
