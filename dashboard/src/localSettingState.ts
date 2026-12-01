// One subscribed view of a machine-local setting. Readers share periodic reads
// and change answers; an older answer never replaces a newer one. A setting
// also delivered otherwise (`./storyReviewStates.ts`) offers those answers,
// pauses its recurring read while they arrive and resumes it one interval
// later.
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

export function localSettingState<Answer, Change>(
  request: (change?: Change) => Promise<Answer>,
  // Whether an answer may replace the one shown; by default any later one.
  replaces: (candidate: Answer, shown: Answer) => boolean = () => true,
) {
  let answer: Answer | undefined;
  let issued = 0;
  let shown = 0;
  let generation = 0;
  let recurring = true;
  let interval: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const show = (received: Answer) => {
    if (answer !== undefined && !replaces(received, answer)) return;
    answer = received;
    for (const listener of listeners) listener();
  };
  const answered = async (asked: Promise<Answer>) => {
    const sequence = ++issued;
    const from = generation;
    const received = await asked;
    if (from !== generation || sequence <= shown) return;
    shown = sequence;
    show(received);
  };
  const read = () => {
    void answered(request()).catch(() => undefined);
  };
  const recur = () => {
    if (recurring && listeners.size !== 0 && interval === undefined)
      interval = setInterval(read, checkIntervalMs);
  };
  return {
    snapshot: () => answer,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        if (recurring || answer === undefined) read();
        recur();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size !== 0) return;
        clearInterval(interval);
        interval = undefined;
        generation += 1;
        answer = undefined;
      };
    },
    change: (change: Change) => answered(request(change)),
    // An answer delivered without a request; it stops the recurring read.
    offer: (received: Answer) => {
      recurring = false;
      clearInterval(interval);
      interval = undefined;
      show(received);
    },
    // Resumes the recurring read, its first read one interval from now.
    resume: () => {
      recurring = true;
      recur();
    },
  };
}
