// A plain local history with its own mailbox records, polled directly at the
// coverage boundary, for the observer's inherited evidence
// (ci-excluded-revision.mjs) over provider facts only; `complete` runs
// `completeRevision` in process over that history, with no worker.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { completeRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-complete.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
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
  mkdirSync(repoDir);
  await git(repoDir, "init", "-q", "-b", "main");
  const directory = createMailbox(
    { mode: "execution", repo: "owner/repo", branch: "main" },
    { root: repoDir, storage: root },
  );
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
    // `count` planning-only edges `edge-1`… on top of main, each one parent
    // and one `.planning/edge-<n>.md` file like `planning`, written by one
    // `git fast-import`; returns their SHAs oldest first.
    planningEdges: (count) => importPlanningEdges(root, repoDir, count),
    register: (sha) => registerPushedRevision(directory, sha),
    // A registered planning-only revision on top of the history so far.
    async registeredPlanning(name) {
      const sha = await commit({ [`.planning/${name}.md`]: name });
      registerPushedRevision(directory, sha);
      return sha;
    },
    record,
    effective: (sha, now) => effectiveCoverage(record(sha), now),
    // One completion read of the recorded coverage, without waiting.
    complete: (sha) =>
      completeRevision(directory, sha, {
        root: repoDir,
        storage: root,
        workerLiveness: () => "alive",
        cancellation: AbortSignal.abort(),
      }),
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

function importPlanningEdges(root, repoDir, count) {
  const marks = join(root, "edge-marks");
  const committer = `Test <test@example.test> ${Math.floor(Date.now() / 1000)} +0000`;
  const edges = [...Array(count).keys()].map((index) => index + 1);
  const commands = edges.map((edge) => {
    const file = `.planning/edge-${edge}.md`;
    const body = `edge-${edge}`;
    const from = edge === 1 ? "from refs/heads/main^0\n" : "";
    return `commit refs/heads/main\nmark :${edge}\ncommitter ${committer}\ndata ${file.length}\n${file}\n${from}M 100644 inline ${file}\ndata ${body.length}\n${body}\n`;
  });
  execFileSync("git", ["fast-import", "--quiet", `--export-marks=${marks}`], {
    cwd: repoDir,
    input: commands.join(""),
  });
  execFileSync("git", ["read-tree", "refs/heads/main"], { cwd: repoDir });
  const shas = new Map(
    readFileSync(marks, "utf8")
      .trim()
      .split("\n")
      .map((line) => line.slice(1).split(" ")),
  );
  return edges.map((edge) => shas.get(String(edge)));
}

// What the GitHub reader adds to a current attempt of the selected workflow.
export const currentFacts = { check: "ci.yml", context: "push" };
