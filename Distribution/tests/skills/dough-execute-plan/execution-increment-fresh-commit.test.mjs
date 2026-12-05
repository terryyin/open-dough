// Commit refusal and prerequisite repair keep owned work available for retry,
// through the typed fresh commit entry in a real checkout with its hook.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { ownedWork } from "./execution-increment-fresh-test-fixtures.mjs";

// The checkout's pre-commit hook logs each run and, when `rejecting`, fails.
function installHook(w, { rejecting }) {
  mkdirSync(join(w.workspace, ".git/hooks"), { recursive: true });
  writeFileSync(
    join(w.workspace, ".git/hooks/pre-commit"),
    `#!/bin/sh\nprintf 'commit\\n' >> '${w.operations}'\n${rejecting ? "exit 1\n" : ""}`,
    { mode: 0o755 },
  );
}

const quick = () => makeMe.aFreshPreparation.please();

test("staged whitespace refusal retains the index and repairing it permits the same owned work", async (t) => {
  const w = await ownedWork(t);
  writeFileSync(join(w.workspace, "work.txt"), "trailing whitespace \n");
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: quick(),
  });
  assert.equal(refused.operation, "staged whitespace");
  assert.equal(refused.code, 2);
  assert.equal(
    (await git(w.workspace, "show", ":work.txt")).stdout,
    "trailing whitespace \n",
  );
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
  writeFileSync(join(w.workspace, "work.txt"), "repaired\n");
  const repaired = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: quick(),
  });
  assert.equal(repaired.sha, await revParse(w.workspace, "HEAD"));
  assert.equal(
    (await git(w.workspace, "show", "HEAD:work.txt")).stdout,
    "repaired\n",
  );
});

test("a rejecting project hook keeps HEAD and the staged work as commit-failed", async (t) => {
  const w = await ownedWork(t);
  installHook(w, { rejecting: true });
  const attempt = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: quick(),
  });
  assert.equal(attempt.status, "commit-failed");
  assert.equal(readFileSync(w.operations, "utf8"), "commit\n");
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
  assert.equal(
    (await git(w.workspace, "show", ":work.txt")).stdout,
    "owned work\n",
  );
});

test("a Git refusal to sign keeps HEAD and the staged index as commit-failed", async (t) => {
  const w = await ownedWork(t);
  await git(w.workspace, "add", "work.txt");
  const index = (await git(w.workspace, "ls-files", "--stage")).stdout;
  await git(w.workspace, "config", "commit.gpgsign", "true");
  await git(
    w.workspace,
    "config",
    "gpg.program",
    join(w.workspace, "absent-signing-program"),
  );
  const attempt = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: quick(),
  });
  assert.equal(attempt.status, "commit-failed");
  assert.match(attempt.error, /gpg|signing|cannot run/);
  assert.equal((await git(w.workspace, "ls-files", "--stage")).stdout, index);
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

test("a project hook that rejects before Git reads the message reports commit-failed instead of crashing", async (t) => {
  const w = await ownedWork(t);
  installHook(w, { rejecting: true });
  // Larger than a pipe buffer, so Git exits before the whole message is sent.
  const attempt = await commitPreparedExecutionIncrement({
    ...w.request,
    message: `Guarded work\n\n${"unread message body\n".repeat(1 << 14)}`,
    preparation: quick(),
  });
  assert.equal(attempt.status, "commit-failed");
  assert.equal(attempt.operation, "commit");
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

test("failed preparation repair reruns the required operation and never needs a fabricated plan", async (t) => {
  const w = await ownedWork(t);
  const failed = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .loggingTo(w.operations)
      .running(
        "formatting",
        "fs.writeFileSync('work.txt', 'retained\\n'); process.exit(8);",
      )
      .please(),
  });
  assert.equal(failed.operation, "formatting");
  const repaired = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .loggingTo(w.operations)
      .running(
        "formatting",
        "fs.writeFileSync('work.txt', fs.readFileSync('work.txt', 'utf8').replace('retained', 'repaired retained'));",
      )
      .please(),
  });
  assert.equal(repaired.ok, true, JSON.stringify(repaired));
  assert.equal(readFileSync(w.operations, "utf8"), "formatting\nformatting\n");
  assert.equal(
    (await git(w.workspace, "show", "HEAD:work.txt")).stdout,
    "repaired retained\n",
  );
  assert.equal(
    (
      await git(w.workspace, "rev-list", "--count", `${w.head}..HEAD`)
    ).stdout.trim(),
    "1",
  );
  assert.equal((await git(w.workspace, "ls-files", "PLAN.md")).stdout, "");
});
