// One subscribed view of a machine-local setting. Readers share periodic reads
// and change answers; an older answer never replaces a newer one.
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

export function localSettingState<Answer, Change>(
  request: (change?: Change, held?: Answer) => Promise<Answer>,
) {
  let answer: Answer | undefined;
  let issued = 0;
  let shown = 0;
  let saved = 0;
  let generation = 0;
  let interval: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const answered = async (asked: Promise<Answer>, kind: "read" | "change") => {
    const sequence = ++issued;
    const from = generation;
    const received = await asked;
    if (from !== generation) return;
    if (kind === "change") {
      // Even a check started during the save can still see the old file.
      // Only later saves and checks started after success can replace it.
      if (sequence <= saved) return;
      saved = sequence;
      shown = issued;
    } else {
      if (sequence <= shown) return;
      shown = sequence;
    }
    answer = received;
    for (const listener of listeners) listener();
  };
  const read = () => {
    const asked = answer === undefined ? request() : request(undefined, answer);
    void answered(asked, "read").catch(() => undefined);
  };
  return {
    snapshot: () => answer,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        read();
        interval = setInterval(read, checkIntervalMs);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size !== 0) return;
        clearInterval(interval);
        generation += 1;
        answer = undefined;
      };
    },
    change: (change: Change) => answered(request(change), "change"),
  };
}
