// A plain local history with its own mailbox records, polled directly at the
// coverage boundary, for the observer's inherited evidence
// (ci-excluded-revision.mjs) over provider facts only.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { effectiveCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-effective-coverage.mjs";
import { observeRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import {
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  commitFiles,
  planningIgnored,
  pushPolicy,
  workflowPath,
} from "./ci-excluded-revision-test-fixtures.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";

// `listed` are the provider's listed runs, `runs` the poll's exact runs and
// `current(run)` its current attempt.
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
      runs = [],
      current = async (listedRun) => ({ ...listedRun, ...currentFacts }),
      at = 1_000,
      ...lookups
    } = {}) =>
      observeRevisionCoverage(
        directory,
        runs,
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
