import type { Page } from "@playwright/test";
import { githubFor } from "./dashboardTest.ts";
import { rateLimitedAnswer } from "./publishedOrigin.ts";
import type { RepositoryAnswerer } from "./support/fakeGitHub.ts";
import { keepingOrigin } from "./support/publishedRepository.ts";
import type { GhRequest } from "./support/ghRequest.ts";

// GitHub's limit, directing a wait no journey waits out.
export const waitSeconds = 900;

// GitHub's answers from `published`, except that each request `limit` picks
// is refused with the directed wait, `directed` seconds unless a journey
// waits it out -- once a request each of `after` picks has reached GitHub,
// so those are answered as GitHub answers them. Lifted, nothing more is
// refused, and `lift` says when, by the real clock: the server's wait began
// when it received GitHub's refusal, before the page was answered as limited,
// so waiting from then outlasts it.
// Says when, by the real clock, the first refusal was given.
export function limiting(
  page: Page,
  published: RepositoryAnswerer,
  directed = waitSeconds,
) {
  const limited = rateLimitedAnswer(429, { "Retry-After": String(directed) });
  let picked: ((request: GhRequest) => boolean) | undefined;
  let after: readonly ((request: GhRequest) => boolean)[] = [];
  let refusedAt: number | undefined;
  const reached = (wanted: (request: GhRequest) => boolean) =>
    githubFor(page).calls.some(({ request }) => wanted(request));
  const answer: RepositoryAnswerer = async (call) => {
    if (picked?.(call.request) !== true) return published(call);
    while (!after.every(reached)) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    refusedAt ??= Date.now();
    return limited;
  };
  return {
    answer: keepingOrigin(answer, published),
    limit(
      chosen: (request: GhRequest) => boolean,
      ...once: readonly ((request: GhRequest) => boolean)[]
    ) {
      picked = chosen;
      after = once;
    },
    lift() {
      picked = undefined;
      return Date.now();
    },
    refusedAt: () => refusedAt ?? Number.NaN,
  };
}
