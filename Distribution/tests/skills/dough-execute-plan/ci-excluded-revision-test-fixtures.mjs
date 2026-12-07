// Published histories whose later pushes the workflow's push trigger may
// exclude, for the observer's inherited evidence (ci-excluded-revision.mjs):
// a real installed observer journey over GitHub-shaped provider facts, and a
// plain local history polled directly at the coverage boundary.
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { effectiveCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-effective-coverage.mjs";
import { observeRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import {
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { hostSessionOwner } from "../../../src/skills/dough-execute-plan/scripts/ci-host-bridge.mjs";
import { claimMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";
import {
  launchComplete,
  parseReceipt,
} from "./ci-mailbox-await-test-fixtures.mjs";
import { listedADozenMore } from "./ci-integrated-state-github-test-fixtures.mjs";
import { createIntegratedStateJourney } from "./ci-integrated-state-journey-test-fixtures.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";

const exec = promisify(execFile);

export const workflowPath = ".github/workflows/ci.yml";
export const pushPolicy = { check: "ci.yml", context: "push" };
export const workflowIgnoring = (...patterns) => `name: CI
on:
  push:
    paths-ignore:
${patterns.map((pattern) => `      - "${pattern}"`).join("\n")}
jobs:
  covered:
    runs-on: ubuntu-latest
    steps:
      - run: true
`;
const planningIgnored = workflowIgnoring(".planning/**");
const session = { session_id: "excluded-revision-coordinator" };

async function publishExcludedHistory(journey, sourceRun, interveningPushes) {
  const a = await journey.publishWorkflow();
  const run = journey.recordRun(a, await sourceRun(a));
  const intervening = await interveningPushes?.();
  const d = await journey.publishPlanning("d");
  return { a, run, ...intervening, d };
}
export const publishExcludedPush = (journey, sourceRun) =>
  publishExcludedHistory(journey, sourceRun);
// A ran; B, another writer's C and D each published only planning records.
export const publishThreeExcludedPushes = (journey, sourceRun) =>
  publishExcludedHistory(journey, sourceRun, async () => {
    const b = await journey.publishPlanning("b");
    const c = await journey.publishPlanningFromAnotherWriter("c");
    return { b, c };
  });
export const ran = (journey, failed) => async (sha) => ({
  state: "completed",
  executed: await journey.runCovered(sha, failed),
});
export const running = async () => ({ state: "in_progress" });
// A's listed run ends, green unless `failed`.
export const endSourceRun = async (journey, { a, run }, failed) =>
  journey.recordRun(a, { ...(await ran(journey, failed)(a)), id: run });

async function commitFiles(checkout, files) {
  for (const [file, body] of Object.entries(files)) {
    mkdirSync(dirname(join(checkout, file)), { recursive: true });
    writeFileSync(join(checkout, file), body);
    await git(checkout, "add", "-f", file);
  }
  await git(checkout, "commit", "-m", Object.keys(files).join(" "));
  return revParse(checkout, "HEAD");
}

// The integrated-state journey on a target whose workflow ignores planning
// paths. `publish(files)` is one push of one commit by the coordinator,
// straight to the target: only the published history shape matters here, and
// the integrated-state journeys prove the real publication path.
export async function createExcludedRevisionJourney(t, options) {
  const journey = await createIntegratedStateJourney(t, options);
  const { fixture } = journey;
  const publish = async (files) => {
    fixture.candidateSha = await commitFiles(fixture.execution, files);
    await git(
      fixture.execution,
      "push",
      "-q",
      "origin",
      "HEAD:refs/heads/main",
    );
    return fixture.candidateSha;
  };
  const cli = join(fixture.skill, "scripts/ci-mailbox.mjs");
  const root = fixture.execution;
  const env = { ...fixture.env, CLAUDE_CODE_SESSION_ID: session.session_id };
  // Runs `wait(cancelWith)`, cancelling it once only an erroneous wait for a
  // run at the skipped revision is still waiting (see `listedADozenMore`).
  async function beforeDiscoveryGuard(wait) {
    const settled = new AbortController();
    let cancel = () => undefined;
    const guard = listedADozenMore(journey.listings, settled.signal).then(
      (outlasted) => outlasted && cancel(),
    );
    try {
      return await wait((cancellation) => {
        cancel = cancellation;
      });
    } finally {
      settled.abort();
      await guard;
    }
  }
  return {
    ...journey,
    publish,
    publishWorkflow: () => publish({ [workflowPath]: planningIgnored }),
    publishPlanning: (name) => publish({ [`.planning/${name}.md`]: name }),
    // Another writer's planning-only publication, which the coordinator then
    // builds on.
    async publishPlanningFromAnotherWriter(name) {
      const { sha } = await journey.publishFromAnotherWriter(
        `.planning/${name}.md`,
        { waiting: true },
      );
      await git(fixture.execution, "pull", "-q", "--ff-only", "origin", "main");
      return sha;
    },
    registerPush: (directory, sha) =>
      exec(process.execPath, [cli, "register-push", directory, sha], {
        cwd: root,
        env: fixture.env,
      }),
    // The coordinator's host session owns the observer, as after `deliver`.
    claim: (directory) =>
      claimMailbox(
        directory,
        hostSessionOwner({ host: "claude", session, root }),
      ),
    // The installed `complete-revision` receipt for `sha`, within the guard.
    completeRevision: (directory, sha) =>
      beforeDiscoveryGuard(async (cancelWith) => {
        const waiting = launchComplete(
          fixture.teardown,
          fixture.env,
          directory,
          sha,
          cli,
        );
        await waiting.waitForCancellationReady();
        cancelWith(() => waiting.child.kill("SIGTERM"));
        return parseReceipt((await waiting.completed).stdout);
      }),
    // The installed completion recovery for `sha` on the coordinator's
    // observer of the target, replacing an ended one, within the guard.
    recoverCompletion: (sha) =>
      beforeDiscoveryGuard(async (cancelWith) => {
        const cancellation = new AbortController();
        cancelWith(() => cancellation.abort());
        const { recoverExecutionCompletion } = await journey.installedModule(
          "execution-completion-recovery.mjs",
        );
        const recovered = await recoverExecutionCompletion({
          workspace: root,
          acceptedSha: sha,
          targetRef: "refs/heads/main",
          repo: "owner/repo",
          host: "claude",
          session,
          env,
          root,
          storage: fixture.storage,
          cancellation: cancellation.signal,
        });
        fixture.stopAtTeardown(recovered.observation?.directory);
        return recovered;
      }),
    // The installed read-only wait's receipt for `sha`.
    async awaitRevision(directory, sha) {
      const { stdout } = await exec(
        process.execPath,
        [cli, "await-revision", directory, sha],
        { cwd: fixture.execution, env: fixture.env },
      );
      return parseReceipt(stdout);
    },
    inheritedOutcome: (directory, sha, outcome, attempt = 1) =>
      journey.awaitCoverage(
        directory,
        sha,
        ({ inherited }) =>
          inherited?.source.outcome === outcome &&
          inherited.source.attempt === attempt,
        `${outcome} inherited by ${sha}`,
      ),
  };
}

// A local history with its own mailbox records, polled directly: `listed`
// are the provider's listed runs and `current(run)` its current attempt.
export async function createPolledHistory(t, workflow = planningIgnored) {
  const root = mkdtempSync(join(tmpdir(), "excluded-revision-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repoDir = join(root, "repo");
  const directory = join(root, "mailbox");
  mkdirSync(repoDir);
  mkdirSync(directory);
  await git(repoDir, "init", "-q", "-b", "main");
  await git(repoDir, "config", "user.email", "test@example.test");
  await git(repoDir, "config", "user.name", "Test");
  const commit = (files) => commitFiles(repoDir, files);
  const pushed = await commit({ [workflowPath]: workflow, "src.txt": "1" });
  const record = (sha) =>
    readRevisionCoverage(directory).find((revision) => revision.sha === sha);
  return {
    repoDir,
    directory,
    commit,
    // The pushed basis and its listed green push run.
    pushed,
    pushedRun: run({ databaseId: 71, headSha: pushed }),
    planning: (name) => commit({ [`.planning/${name}.md`]: name }),
    register: (sha) => registerPushedRevision(directory, sha),
    // A registered planning-only revision on top of the history so far.
    async registeredPlanning(name) {
      const sha = await commit({ [`.planning/${name}.md`]: name });
      registerPushedRevision(directory, sha);
      return sha;
    },
    record,
    effective: (sha, now) => effectiveCoverage(record(sha), now),
    poll: ({
      listed = [],
      current = async (listedRun) => ({ ...listedRun, ...currentFacts }),
      at = 1_000,
      ...lookups
    } = {}) =>
      observeRevisionCoverage(
        directory,
        [],
        { repo: "owner/repo", branch: "main", root: repoDir },
        at,
        {
          discoverIntegratedCandidates: async () => listed,
          readCurrentAttempt: current,
          pushExclusionPolicy: pushPolicy,
          ...lookups,
        },
      ),
  };
}

// What the GitHub reader adds to a current attempt of the selected workflow.
export const currentFacts = { check: "ci.yml", context: "push" };
