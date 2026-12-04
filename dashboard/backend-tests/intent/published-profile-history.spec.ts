// One bulk profile read at a pin answers each reachable head's profile paths
// exactly as that head's own `git log -G` query, on real Git history.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { publishedStoryHistory } from "../../server/publishedStoryHistory.ts";
import { runGit } from "../../server/gitRunner.ts";
import { expect, test } from "vitest";
import { historyFacts } from "../support/publishedStoryHistoryFixture.ts";
import {
  endpointIdentity,
  endpointProfilePath,
} from "../support/comparisonEndpointPrefix.ts";
import { gitTrace2Starts } from "../support/gitTrace2Starts.ts";

const claimBy = (name: string) =>
  makeMe.anAgentProfile
    .executing({
      name,
      identity: endpointIdentity,
      mode: "story-branch",
      branch: "story",
    })
    .please();
const profilePath = (name: string) => `.planning/${agentIdentity(name).path}`;
// The story branch removes its claim at `done`; other branch history claims
// for Akiho, and the landing merge's own edit claims for Yuma.
const branchedFacts = makeMe.aRepository
  .withRevision("start", { files: { "shared.txt": "original\n" } })
  .withRevision("claim", { agentProfiles: [claimBy("Yui")] })
  .withRevision("done", { remove: [profilePath("Yui")] })
  .withRevision("other", {
    parents: ["start"],
    agentProfiles: [claimBy("Akiho")],
  })
  .withRevision("landing", {
    parents: ["other", "done"],
    agentProfiles: [claimBy("Yuma")],
  })
  .please();

const pickaxePaths = async (cwd: string, head: string) => [
  ...new Set(
    (
      await runGit(
        [
          "log",
          "--full-history",
          "--format=",
          "--name-only",
          `-G${endpointIdentity}`,
          head,
          "--",
          ".planning/agents",
        ],
        { cwd, maxBuffer: 1024 * 1024 },
      )
    ).stdout
      .split("\n")
      .filter(Boolean),
  ),
];

test("one read at the pin answers the pin and an earlier completion with their own reachable profile paths", async () => {
  const repository = await materializeRepository(branchedFacts);
  try {
    const r = repository.revisions;
    const cwd = repository.integration;
    const trace = path.join(repository.fixture, "profile-trace.json");
    const history = publishedStoryHistory({
      cwd,
      maxBuffer: 1024 * 1024,
      env: { GIT_TRACE2_EVENT: trace },
    });
    const within = (head: string) =>
      history.profilePathsWithin(
        r.landing,
        head,
        ".planning/agents",
        endpointIdentity,
      );
    const [atPin, atCompletion, atOther] = await Promise.all([
      within(r.landing),
      within(r.done),
      within(r.other),
    ]);
    expect(atPin.toSorted()).toEqual(
      [profilePath("Akiho"), profilePath("Yui")].toSorted(),
    );
    expect(atPin.toSorted()).toEqual(
      (await pickaxePaths(cwd, r.landing)).toSorted(),
    );
    expect(atCompletion).toEqual([profilePath("Yui")]);
    expect(atCompletion).toEqual(await pickaxePaths(cwd, r.done));
    expect(atOther).toEqual([profilePath("Akiho")]);
    expect(atOther).toEqual(await pickaxePaths(cwd, r.other));
    const calls = await gitTrace2Starts(trace);
    expect(
      calls.filter((args) => args[0] === "log" && args.includes("-p")),
    ).toHaveLength(1);
    expect(
      calls.filter((args) => args.some((arg) => arg.startsWith("-G"))),
    ).toHaveLength(0);
  } finally {
    await repository.cleanup();
  }
});

// Answers `head` from a fresh history reading at `pin`, with the Git
// commands it started.
const fallbackAt = async (
  repository: Awaited<ReturnType<typeof materializeRepository>>,
  pin: string,
  head: string,
) => {
  const trace = path.join(repository.fixture, "fallback-trace.json");
  const paths = await publishedStoryHistory({
    cwd: repository.integration,
    maxBuffer: 1024 * 1024,
    env: { GIT_TRACE2_EVENT: trace },
  }).profilePathsWithin(pin, head, ".planning/agents", endpointIdentity);
  const patchReads = (await gitTrace2Starts(trace)).filter(
    (args) => args[0] === "log" && args.includes("-p"),
  );
  return { paths, patchReads };
};

test("a head the pin does not reach keeps the head's own Git query", async () => {
  const repository = await materializeRepository(branchedFacts);
  try {
    const r = repository.revisions;
    const { paths, patchReads } = await fallbackAt(
      repository,
      r.done,
      r.landing,
    );
    expect(paths).toEqual(
      await pickaxePaths(repository.integration, r.landing),
    );
    expect(patchReads).toHaveLength(0);
  } finally {
    await repository.cleanup();
  }
});

test("a shallow graph keeps the head's own Git query", async () => {
  const repository = await materializeRepository(branchedFacts);
  try {
    const r = repository.revisions;
    const cwd = repository.integration;
    await writeFile(path.join(cwd, ".git", "shallow"), `${r.done}\n`);
    const { paths, patchReads } = await fallbackAt(
      repository,
      r.landing,
      r.landing,
    );
    expect(paths).toEqual(await pickaxePaths(cwd, r.landing));
    expect(patchReads).toHaveLength(0);
  } finally {
    await repository.cleanup();
  }
});

test("the published completion history's removed claim profile matches its Git query at the landing", async () => {
  const repository = await materializeRepository(historyFacts);
  try {
    const r = repository.revisions;
    const cwd = repository.integration;
    const history = publishedStoryHistory({ cwd, maxBuffer: 1024 * 1024 });
    for (const head of [r.landing, r.done, r.trunk])
      expect(
        await history.profilePathsWithin(
          r.landing,
          head,
          ".planning/agents",
          endpointIdentity,
        ),
      ).toEqual([endpointProfilePath]);
    expect(await pickaxePaths(cwd, r.landing)).toEqual([endpointProfilePath]);
  } finally {
    await repository.cleanup();
  }
});
