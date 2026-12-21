// A machine that launched one Claude Code cloud execution, and the origin that
// execution published to: real repositories for the pass that deletes its
// merged branch (../../server/mergedCloudBranches.ts). Each case owns its
// machine home, origin and Review repository. Waiting for that pass to end is
// what lets a case say that a branch stayed.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { completionRevision } from "../../../Distribution/tests/support/completion-revision.mjs";
import type { RepositoryDescription } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { hostedLaunchLine } from "../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-start.mjs";
import { claimCommitMessage } from "../../../Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { replaceRecords } from "../../server/launchRecordDocument.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { ensureReviewRepository } from "../../server/reviewRepositoryStorage.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";

export const story = makeMe.aBacklogEntry
  .with({
    identity: "SEED-7#atlas",
    href: "seeds/SEED-7.md#atlas",
    title: "Find atlases",
  })
  .please();
export const launch = "f441ec7e-5957-456e-b505-1c640003cc1c";
export const earlierLaunch = "0c1d2e3f-5957-456e-b505-1c640003cc1c";
export const branch = "claude/find-atlases-5jc5af";

export const take = (
  taking: string,
  name: string,
  onBranch = branch,
  identity = story.identity,
) => ({
  message: `${claimCommitMessage(identity, `claude-cloud.${taking}`)}${hostedLaunchLine({ launch: taking })}`,
  backlog: { taken: [story] },
  agentProfiles: [
    makeMe.anAgentProfile
      .executing({
        name,
        identity,
        mode: "story-branch",
        branch: onBranch,
        host: "claude",
      })
      .please(),
  ],
});
export const closure = completionRevision({
  story,
  queued: [],
  developer: "Cloud Developer",
  agent: "Yumi",
});

// One Take, its closure, then a commit after it.
export const run = makeMe.aRepository
  .withRevision("base", { backlog: { queued: [story] } })
  .withRevision("take", take(launch, "Yumi"))
  .withRevision("closure", closure)
  .withRevision("late", { files: { "late.txt": "late\n" } });
export const finished = run
  .withBranch("main", "closure")
  .withBranch(branch, "closure")
  .please();

export const cloudLaunch = (revision: string, id = launch) =>
  makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({ cloud: `session_${id.slice(0, 8)}` })
    .asHostedLaunch({ launch: id, revision });

export async function machineWith<Name extends string>(
  description: RepositoryDescription<Name>,
  records: (revisions: Record<Name, string>) => readonly LaunchRecord[],
) {
  const { repository, source, signal } = await opened(description);
  const { origin, revisions } = repository;
  // The time a kept branch rests by; a case moves it.
  const clock = { now: 0 };
  const refresh = new ProjectRefresh({
    reuseMs: () => 0,
    now: () => clock.now,
  });
  onTestFinished(() => refresh.close());
  const keep = () =>
    replaceRecords(() => ({ [source.id]: [...records(revisions)] }));
  await keep();
  const review = await ensureReviewRepository(source, signal);
  expect(review).toBe(reviewRepositoryPath(source));
  const check = async () => {
    const { value } = (await refresh.trunks.demand(
      source,
      refresh.pinned,
      signal,
    )) as { value: { trunk: unknown } };
    return value.trunk;
  };
  // Origin's side of each request, run before Git serves it.
  const serving = (service: "upload-pack" | "receive-pack", script: string) => {
    const log = path.join(repository.fixture, `${service}.log`);
    const wrapper = path.join(repository.fixture, service);
    writeFileSync(log, "");
    writeFileSync(
      wrapper,
      `#!/bin/sh\necho call >> '${log}'\n${script}\nexec git ${service} "$@"\n`,
      { mode: 0o755 },
    );
    git(review, "config", `remote.origin.${service.replace("-", "")}`, wrapper);
    return () => readFileSync(log, "utf8").split("\n").length - 1;
  };
  // Each launch as its record keeps it.
  const hosted = async () =>
    (await keptRecords(source.id)).map(({ hostedLaunch }) => hostedLaunch);
  return {
    origin,
    fixture: repository.fixture,
    revisions,
    source,
    refresh,
    clock,
    keep,
    check,
    serving,
    // One read of the project, and the pass that follows it.
    async read() {
      const trunk = await check();
      await refresh.mergedCloudBranches.ended();
      return trunk;
    },
    head: (name: string) =>
      git(
        origin,
        "for-each-ref",
        "--format=%(objectname)",
        `refs/heads/${name}`,
      ),
    settled: async () => (await hosted()).map((kept) => kept?.settled),
    hosted,
  };
}

// A machine whose finished execution pushed once more after its closure
// reached trunk.
export const lateMachine = () =>
  machineWith(
    run.withBranch("main", "closure").withBranch(branch, "late").please(),
    ({ base }) => [cloudLaunch(base).please()],
  );

// A machine that launched the finished execution.
export const finishedMachine = () =>
  machineWith(finished, ({ base }) => [cloudLaunch(base).please()]);
