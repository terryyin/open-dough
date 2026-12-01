// The revision stream's silence deadline (`./revisionStreamSchedule.ts`).
import { readWaitLimitMs } from "./authenticatedReadRules.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

// Allow one check interval plus the shared read wait bound for a Git answer.
// Count from the last successful answer or the start of observation, across
// failed or hung opens.
export const revisionStreamSilenceMs = checkIntervalMs + readWaitLimitMs;

// One deadline: `arm` (re)starts it, `clear` stops it, and `onSilent` runs
// when it passes.
export function streamSilenceWatch(onSilent: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const clear = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };
  const arm = () => {
    clear();
    timer = setTimeout(() => {
      timer = undefined;
      onSilent();
    }, revisionStreamSilenceMs);
  };
  return { arm, clear };
}
