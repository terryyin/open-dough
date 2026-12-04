// Real Git and native Trace2 observe recovery facts and query reuse.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  publishedStoryHistory,
  type PublishedStoryHistory,
} from "../../server/publishedStoryHistory.ts";
import { storyCompletionEndpoints } from "../../server/storyCompletionEndpoints.ts";
import { expect, test } from "vitest";
import {
  historyFacts,
  historySource,
} from "../support/publishedStoryHistoryFixture.ts";
import {
  endpointIdentity,
  endpointAuthor,
  endpointProfilePath,
} from "../support/comparisonEndpointPrefix.ts";
import { gitTrace2Starts } from "../support/gitTrace2Starts.ts";

test("one completion recovery reuses immutable claim history and ancestry without changing endpoint facts", async () => {
  const repository = await materializeRepository(historyFacts);
  try {
    const r = repository.revisions;
    const trace = path.join(repository.fixture, "history-trace.json");
    const recovered = await storyCompletionEndpoints(
      historySource,
      endpointIdentity,
      r.landing,
      {
        cwd: repository.integration,
        maxBuffer: 64 * 1024 * 1024,
        env: { GIT_TRACE2_EVENT: trace },
      },
    );
    expect(recovered).toMatchObject({
      kind: "facts",
      facts: {
        identity: endpointIdentity,
        completion: r.landing,
        agent: endpointAuthor.name,
        mode: "story-branch",
        branch: "story",
        storyStart: r.start,
        claims: [r.claim],
        landing: { merge: r.landing, branchSide: r.done },
      },
      claim: { claims: [r.claim], storyStart: r.start },
    });
    const calls = await gitTrace2Starts(trace);
    expect(
      calls.filter(
        (args) => args[0] === "rev-list" && args.includes("--fixed-strings"),
      ),
    ).toEqual([]);
    const agents = calls.filter(
      (args) => args[0] === "log" && args.includes("--full-history"),
    );
    expect(agents.length).toBeGreaterThan(0);
    expect(new Set(agents.map((args) => JSON.stringify(args))).size).toBe(
      agents.length,
    );
    expect(calls.filter((args) => args[0] === "merge-base")).toEqual([]);
    expect(
      calls.filter((args) => args[0] === "rev-list" && args.includes("--stdin"))
        .length,
    ).toBeGreaterThan(0);
  } finally {
    await repository.cleanup();
  }
});

// Observes a fresh history on the complete graph, then on one shallow at `done`.
async function onCompleteThenShallow<T>(
  observe: (
    history: PublishedStoryHistory,
    revisions: readonly string[],
    cwd: string,
  ) => Promise<T>,
): Promise<[T, T]> {
  const repository = await materializeRepository(historyFacts);
  try {
    const call = { cwd: repository.integration, maxBuffer: 1024 * 1024 };
    const revisions = Object.values<string>(repository.revisions);
    const complete = await observe(
      publishedStoryHistory(call),
      revisions,
      call.cwd,
    );
    await writeFile(
      path.join(call.cwd, ".git", "shallow"),
      `${repository.revisions.done}\n`,
    );
    return [
      complete,
      await observe(publishedStoryHistory(call), revisions, call.cwd),
    ];
  } finally {
    await repository.cleanup();
  }
}

test("shared ancestry answers as Git does on complete and shallow graphs", async () => {
  const [complete, shallow] = await onCompleteThenShallow(
    async (history, revisions, cwd) => {
      const pairs = revisions.flatMap((a) =>
        revisions.map((d) => [a, d] as const),
      );
      const shared = await Promise.all(
        pairs.map(([a, d]) => history.isAncestor(a, d)),
      );
      const native = await Promise.all(
        pairs.map(([a, d]) =>
          git(cwd, "merge-base", "--is-ancestor", a, d).then(
            () => true,
            () => false,
          ),
        ),
      );
      expect(shared).toEqual(native);
      return native.filter(Boolean).length;
    },
  );
  expect(shallow).toBeLessThan(complete);
});

test("shared author walks answer as Git does on complete and shallow graphs", async () => {
  await onCompleteThenShallow(async (history, revisions, cwd) => {
    for (const head of revisions)
      expect(
        (await history.authoredAt(head, endpointAuthor.email))
          .map(({ commit, parents }) => [commit, ...parents].join(" "))
          .join("\n"),
      ).toBe(
        (
          await git(
            cwd,
            "rev-list",
            "--topo-order",
            "--parents",
            "--fixed-strings",
            `--author=<${endpointAuthor.email}>`,
            head,
          )
        ).stdout.trim(),
      );
  });
});

test("profile batches distinguish their revision input and path while concurrent fixed reads share their native work", async () => {
  const repository = await materializeRepository(historyFacts);
  try {
    const r = repository.revisions;
    const trace = path.join(repository.fixture, "batch-trace.json");
    await writeFile(
      path.join(repository.integration, ".git", "shallow"),
      `${r.landing}\n`,
    );
    const call = {
      cwd: repository.integration,
      maxBuffer: 1024 * 1024,
      env: { GIT_TRACE2_EVENT: trace },
    };
    const history = publishedStoryHistory(call);
    const [first, repeated] = await Promise.all([
      history.profileTextsAt(endpointProfilePath, [r.claim, r.work]),
      history.profileTextsAt(endpointProfilePath, [r.claim, r.work]),
    ]);
    expect(first).toEqual(repeated);
    expect([...first.keys()]).toEqual([r.claim, r.work]);
    expect(await history.profileTextsAt(endpointProfilePath, [r.done])).toEqual(
      new Map(),
    );
    expect(await history.profileTextsAt("shared.txt", [r.work])).toEqual(
      new Map([[r.work, "story edit\ntrunk original\n"]]),
    );
    expect(
      await publishedStoryHistory(call).profileTextsAt(endpointProfilePath, [
        r.claim,
        r.work,
      ]),
    ).toEqual(first);
    const calls = await gitTrace2Starts(trace);
    expect(
      calls.filter(
        (args) => args[0] === "cat-file" && args[1] === "--batch-check",
      ),
    ).toHaveLength(4);
    expect(
      calls.filter((args) => args[0] === "cat-file" && args[1] === "--batch"),
    ).toHaveLength(3);
  } finally {
    await repository.cleanup();
  }
});
