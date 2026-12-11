// Trunk Mode closure fixture: the managed-delivery fixture's execution
// worktree with story wrap-up and Dough Land installed beside execute-plan,
// a real observer mailbox, and a controlled CI adapter. `finish` runs as the
// agent runs it: the installed command in a child process.
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { makeMe } from "../../support/makeMe.mjs";
import {
  hostSessionOwner,
  resolveHostSession,
} from "../../../src/skills/dough-execute-plan/scripts/ci-host-bridge.mjs";
import { claimMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";
import { registerPushedRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { recordAcceptedIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-session-evidence.mjs";
import { executionBudgetMs } from "../../../src/skills/dough-execute-plan/scripts/watch-ci-execution.mjs";
import { acceptedIncrement } from "../dough-execute-plan/execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { publishJson } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { ignoreInstalledSkills } from "../dough-execute-plan/ci-installed-checkouts-test-fixtures.mjs";
import { deliverThroughCli } from "../dough-execute-plan/execution-increment-managed-delivery-cli-test-fixtures.mjs";
import {
  createManagedFixture,
  deploySkill,
  git,
} from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import { revParse } from "../dough-execute-plan/publication-test-fixtures.mjs";
import { sessionRecordCommits } from "./trunk-closure-session-record-test-fixtures.mjs";

const skills = fileURLToPath(new URL("../../../src/skills/", import.meta.url));
export const session = "trunk-closure-coordinator";

function install(name, checkout, platform) {
  const source = join(skills, name);
  const skill = join(checkout, platform, "skills", name);
  mkdirSync(skill, { recursive: true });
  cpSync(source, skill, {
    recursive: true,
    filter: (path) => !/test|fixture/.test(path.slice(source.length)),
  });
}

// Installs story wrap-up and Dough Land beside execute-plan in the fixture's
// execution worktree. The worktree stays clean: installed skills and the
// project's CI configuration are ignored as a project would commit or ignore
// them.
export async function installClosureSkills(fixture, platform = ".claude") {
  install("dough-story-wrap-up", fixture.execution, platform);
  install("dough-land", fixture.execution, platform);
  await ignoreInstalledSkills(fixture.execution);
}

// `description` is the repository the closure harness is installed on.
export async function createTrunkClosureFixture(t, { description } = {}) {
  const fixture = await createManagedFixture({
    description,
    platform: ".claude",
  });
  t.after(fixture.cleanup);
  await installClosureSkills(fixture);
  fixture.env = { ...fixture.env, CLAUDE_CODE_SESSION_ID: session };
  return fixture;
}

// Installs the closure skills in the default checkout too, as a project that
// installs them per checkout has them there once the worktree is gone.
export function installInIntegration(fixture, platform = ".claude") {
  deploySkill(fixture.integration, platform);
  install("dough-story-wrap-up", fixture.integration, platform);
  install("dough-land", fixture.integration, platform);
}

// Returns an environment whose `git` records every push it runs, and a reader
// for those recorded pushes apart from session record commits, which the
// record stage's tests observe.
export function recordPushes(fixture, env = fixture.env) {
  const bin = join(fixture.fixture, "bin");
  const log = join(fixture.fixture, "pushes.log");
  const real = execFileSync("sh", ["-c", "command -v git"], {
    encoding: "utf8",
  }).trim();
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "git"),
    `#!/bin/sh\ncase " $* " in *" push "*) printf '%s\\n' "$*" >>'${log}' ;; esac\nexec '${real}' "$@"\n`,
    { mode: 0o755 },
  );
  const closurePush = (line, records) =>
    !records.has(line.match(/([0-9a-f]{40}):/)?.[1]);
  return {
    env: { ...env, PATH: `${bin}:${env.PATH}` },
    pushes: () => {
      if (!existsSync(log)) return [];
      const records = sessionRecordCommits(fixture.origin);
      const lines = readFileSync(log, "utf8").trim().split("\n");
      return lines.filter((line) => closurePush(line, records));
    },
  };
}

// The before-cleanup commit accepted through the installed `deliver`, leaving
// its observer live for `finish` to recover. `options` reach `deliverThroughCli`.
export async function deliverBeforeCleanupThroughCli(fixture, options = {}) {
  const { delivered } = await deliverThroughCli(fixture, {
    base: fixture.trunkSha,
    ...options,
  });
  assert.equal(delivered.publication, "accepted");
  assert.equal(delivered.observation.state, "attached");
  return delivered;
}

// Arrange an already accepted increment on a real origin and observer using
// the same evidence and revision-record contracts as managed delivery. Cases
// testing delivery itself keep deliverBeforeCleanupThroughCli.
export async function acceptObservedIncrement(
  fixture,
  directory,
  base = fixture.trunkSha,
) {
  const candidate = await acceptedIncrement(fixture);
  recordAcceptedIncrement(fixture.execution, { base, candidate });
  assert.equal(registerPushedRevision(directory, candidate)?.sha, candidate);
  return candidate;
}

// The ordinary Claude coordinator has an armed, claimed observer and an
// accepted before-cleanup revision. This is the initial state finish needs;
// bridge readiness and the full managed-delivery journey have separate proof.
export async function prepareObservedBeforeCleanup(fixture) {
  const root = fixture.execution;
  const directory = await fixture.startExecutionMailbox(
    {
      mode: "execution",
      repo: "owner/project",
      branch: "main",
      maxDurationMs: executionBudgetMs,
    },
    { root, storage: fixture.storage, env: fixture.env },
  );
  const host = "claude";
  const owner = hostSessionOwner({
    host,
    root,
    session: resolveHostSession({ host, env: fixture.env }),
  });
  assert.ok(owner);
  assert.equal(claimMailbox(directory, owner), true);
  const beforeCleanup = await acceptObservedIncrement(fixture, directory);
  return { beforeCleanup, directory };
}

// Commits the final closure in the execution worktree and returns its SHA.
export async function commitFinalClosure(fixture, file = "closure.txt") {
  writeFileSync(join(fixture.execution, file), "final closure\n");
  await git(fixture.execution, "add", file);
  await git(fixture.execution, "commit", "-m", "final closure");
  return revParse(fixture.execution, "exec/story");
}

// CI reports `outcome` for each SHA once the observer discovers attempts.
export function releaseCi(fixture, outcomes) {
  publishJson(fixture.fixture, "release.json", {
    attempts: Object.entries(outcomes).map(([sha, outcome], index) =>
      makeMe.aCiAdapterAttempt
        .with({
          runId: `run:opaque/closure-${index}`,
          attemptId: `attempt:opaque/closure-${index}`,
          sha,
          outcome,
          url: `https://ci.example.test/run/closure-${index}`,
        })
        .please(),
    ),
  });
}

// Runs the installed `finish` of `host`'s `platform` install in `checkout`;
// the observer it reports stops at teardown.
export async function finishThroughCli(
  fixture,
  {
    beforeCleanup,
    final,
    base = beforeCleanup,
    targetRef = "refs/heads/main",
    extra = [],
    env = fixture.env,
    checkout = fixture.execution,
    host = "claude",
    platform = ".claude",
  },
) {
  const script = join(
    checkout,
    platform,
    "skills/dough-story-wrap-up/scripts/trunk-closure.mjs",
  );
  const args = [
    "finish",
    "--workspace",
    fixture.execution,
    "--branch",
    "exec/story",
    "--before-cleanup",
    beforeCleanup,
    "--final",
    final,
    "--previously-published-base",
    base,
    "--target-ref",
    targetRef,
    "--repo",
    "owner/project",
    "--host",
    host,
    ...extra,
  ];
  const { stdout, stderr, code } = await promisify(execFile)(
    process.execPath,
    [script, ...args],
    { cwd: fixture.fixture, env },
  ).catch((error) => error);
  const result = stdout.trim()
    ? JSON.parse(stdout.trim().split("\n").at(-1))
    : null;
  fixture.stopAtTeardown(result?.observation?.directory);
  return { result, stderr, code: code ?? 0 };
}

export async function branchSha(fixture, branch = "exec/story") {
  return (
    await git(fixture.integration, "rev-parse", "--verify", "-q", branch).catch(
      () => ({ stdout: "" }),
    )
  ).stdout.trim();
}
