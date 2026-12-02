// Intent CI status read boundary (../../server/intentCiStatusRead.ts): refuses
// unsafe judged branch names, the shared branch-read parameter, a pinned
// revision, and a malformed kept form before asking GitHub; a kept read with
// nothing stored answers none without further CI asks (SEED-239 slice 5).
// The configured ref is judged at the head the shared origin-trunk check
// verified, its first parents read from Review, with no GitHub history read;
// a repeat within the check's reuse window still asks CI, and a fresh read
// Git cannot verify answers unread without replacing the kept verdict
// (SEED-435#read-published-ci-inputs-from-local-git slice 2).

import { beforeEach, expect, onTestFinished, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { installAuthenticatedReadMiddleware } from "../../server/authenticatedRead.ts";
import { clearCiStatusAnswers } from "../../server/intentCiStatusAnswers.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  everyRepository,
  publishes,
  type FakeGitHub,
} from "../../test-support/support/fakeGitHub.ts";
import { disconnectOriginThroughServedHomes } from "../../test-support/support/fixtureOriginRoute.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import type { PublishedOrigin } from "../../test-support/support/publishedOrigin.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import type { CiRunAnswer } from "../../test-support/support/baseCiActions.ts";
import {
  judgmentCalls,
  runUrl,
  trunkCi,
  trunkCiHistory,
} from "../../test-support/support/trunkCiAnswers.ts";
import { defaultRepository } from "../../test-support/publishedOriginBasics.ts";
import { authenticatedReadEndpoint } from "../../src/authenticatedReadRules.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";

beforeEach(clearCiStatusAnswers);

// Status reads and judgment calls after serving the published trunk and runs.
type ServedTrunk = {
  readonly asked: () => string[];
  readonly disconnect: () => void;
  readonly ask: (
    query: string,
  ) => Promise<{ readonly status: number; readonly body: unknown }>;
};

function servedTrunk(
  server: {
    readonly github: FakeGitHub;
    readonly origin: string;
  },
  publication: PublishedOrigin,
  runs: readonly CiRunAnswer[],
): ServedTrunk {
  const published = publishes({}, publication);
  const ci = trunkCi(() => runs);
  server.github.serve(
    everyRepository,
    keepingOrigin(
      async (call) => (await ci(call)) ?? published(call),
      published,
    ),
  );
  const before = server.github.calls.length;
  return {
    asked: () => judgmentCalls(server.github.calls.slice(before)),
    disconnect: () => {
      disconnectOriginThroughServedHomes(
        server.github,
        published.origin,
        defaultRepository,
      );
    },
    ask: async (query: string) => {
      const response = await rawRequest({
        url: `${server.origin}${authenticatedReadEndpoint}?source=open-dough&${query}`,
        headers: { Origin: server.origin },
      });
      return {
        status: response.status,
        body: JSON.parse(response.body) as unknown,
      };
    },
  };
}

async function publishedTrunk() {
  const history = await materializeRepository(trunkCiHistory().please());
  onTestFinished(history.cleanup);
  return {
    origin: history.origin,
    revision: history.revisions.published,
    login: history.revisions.login,
  };
}

const passedAtLogin = (login: string) => ({
  branch: "main",
  state: "pass",
  revision: login,
  subject: "Add login",
  laterWithoutResult: 2,
  runUrl,
});

const loginRun = (login: string): CiRunAnswer =>
  makeMe.aCiRun
    .with({ headSha: login, conclusion: "success", url: runUrl })
    .please();

test("the CI status read refuses an unsafe branch name and a pinned revision before asking GitHub", async () => {
  const server = await startInProcessAuthenticatedRead();
  try {
    // No CI runs listed.
    const trunk = await publishedTrunk();
    const { asked, ask } = servedTrunk(server, trunk, []);
    for (const query of [
      "intent=ci-status&judged=main..other",
      "intent=ci-status&judged=has%20space",
      "intent=ci-status&judged=main&judged=other",
      // The shared `branch` parameter names only a branch read.
      "intent=ci-status&branch=main",
      `intent=ci-status&revision=${trunk.revision}`,
    ]) {
      const answer = await ask(query);
      expect(answer.status, query).toBe(400);
    }
    expect(asked()).toEqual([]);
    const answer = await ask("intent=ci-status");
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({
      branch: "main",
      state: "unread",
      freshness: "fresh",
    });
    expect(asked()).toEqual(["actions-runs", "actions-workflow"]);
    const keptNone = await ask("intent=ci-status&kept=1");
    expect(keptNone.status).toBe(200);
    expect(keptNone.body).toEqual({ none: true });
    for (const query of [
      "intent=ci-status&kept=yes",
      "intent=ci-status&kept=1&kept=1",
    ]) {
      const refused = await ask(query);
      expect(refused.status, query).toBe(400);
    }
    expect(asked()).toEqual(["actions-runs", "actions-workflow"]);
  } finally {
    await server.close();
  }
});

test("trunk CI status names the earlier first parent's run at the verified head, and unverified Git keeps that verdict", async () => {
  const server = await startInProcessAuthenticatedRead({
    extraEnv: () => ({ DOUGH_REVISION_CHECK_REUSE_MS: "0" }),
  });
  try {
    const trunk = await publishedTrunk();
    const { asked, ask, disconnect } = servedTrunk(server, trunk, [
      loginRun(trunk.login),
    ]);
    const passed = passedAtLogin(trunk.login);
    const fresh = await ask("intent=ci-status");
    expect(fresh.body).toMatchObject({ ...passed, freshness: "fresh" });
    expect(asked()).toEqual(["actions-runs", "actions-workflow"]);

    disconnect();
    const unverified = await ask("intent=ci-status");
    expect(unverified.body).toMatchObject({
      branch: "main",
      state: "unread",
      reason: "The published head of main could not be verified",
      freshness: "fresh",
    });
    expect(asked()).toEqual(["actions-runs", "actions-workflow"]);
    const kept = await ask("intent=ci-status&kept=1");
    expect(kept.body).toMatchObject({ ...passed, freshness: "kept" });
    expect(asked()).toEqual(["actions-runs", "actions-workflow"]);
  } finally {
    await server.close();
  }
});

test("a repeated trunk CI status uses the eligible verified pin and still asks CI", async () => {
  const server = await startInProcessAuthenticatedRead({
    install: (middlewares) => {
      const refresh = new ProjectRefresh({ reuseMs: () => 60_000 });
      const closeRead = installAuthenticatedReadMiddleware(
        middlewares,
        refresh,
      );
      return async () => {
        try {
          await closeRead();
        } finally {
          await refresh.close();
        }
      };
    },
  });
  try {
    const trunk = await publishedTrunk();
    const { asked, ask, disconnect } = servedTrunk(server, trunk, [
      loginRun(trunk.login),
    ]);
    const passed = passedAtLogin(trunk.login);
    const first = await ask("intent=ci-status");
    expect(first.body).toMatchObject({ ...passed, freshness: "fresh" });
    disconnect();
    const repeat = await ask("intent=ci-status");
    expect(repeat.body).toMatchObject({
      ...passed,
      freshness: "fresh",
    });
    expect(asked()).toEqual([
      "actions-runs",
      "actions-runs",
      "actions-workflow",
      "actions-workflow",
    ]);
  } finally {
    await server.close();
  }
});
