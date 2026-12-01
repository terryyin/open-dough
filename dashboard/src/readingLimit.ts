// The page's one record of GitHub's rate limit on the local `gh` login: the
// page-clock time before which this page withholds reads that always ask
// GitHub. `./authenticatedGet.ts` sets it where the boundary answers a read
// as limited (`retryAfterSeconds`), and Intent reading
// (`./intentReadRecovery.tsx`) also sets it from a limited answer it receives
// (`resumesAt`). A further limited answer only moves it later. It outlives
// the observed project because the limit belongs to the login. The page's
// notice (`./PublishedReadStatus.tsx`) and recovery that reads what the limit
// withheld (`./limitRecovery.ts`) use this time.

import { useEffect, useState, useSyncExternalStore } from "react";

// The page-clock time the limit ends; zero until a limit is met.
let limitedUntil = 0;
// How many limited answers and refusals this page has met: a read can tell
// whether the limit withheld any of its detail.
let limitsMet = 0;
const listeners = new Set<() => void>();

// The record stands until `until`, unless it already stands longer.
function standUntil(until: number): void {
  if (until > limitedUntil) {
    limitedUntil = until;
    for (const listener of listeners) listener();
  }
}

// The boundary answered a read as limited for `retryAfterSeconds` more.
export function noteLimit(retryAfterSeconds: number): void {
  limitsMet += 1;
  standUntil(Date.now() + retryAfterSeconds * 1000);
}

// A reader received a limited answer that resumes at `resumesAt`. The
// boundary's own limited answer was counted where it arrived, so this counts
// nothing.
export function noteLimitUntil(resumesAt: Date): void {
  standUntil(resumesAt.getTime());
}

// When the standing limit ends, or undefined when none stands.
export function standingLimit(): Date | undefined {
  return Date.now() < limitedUntil ? new Date(limitedUntil) : undefined;
}

// Counts a read the standing limit withheld without asking.
export function noteWithheld(): void {
  limitsMet += 1;
}

// Whether the limit has met any read since this was asked.
export function limitsMetSince(): () => boolean {
  const before = limitsMet;
  return () => limitsMet > before;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// When the standing limit ends, re-rendered when it does; undefined when none
// stands.
export function useStandingLimit(): Date | undefined {
  const until = useSyncExternalStore(subscribe, () => limitedUntil);
  const [, setEnded] = useState(0);
  useEffect(() => {
    const left = until - Date.now();
    if (left <= 0) return;
    const ending = setTimeout(() => {
      setEnded((ended) => ended + 1);
    }, left);
    return () => {
      clearTimeout(ending);
    };
  }, [until]);
  return Date.now() < until ? new Date(until) : undefined;
}
