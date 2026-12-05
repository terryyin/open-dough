// Exact owned file declarations preserve other writers' staged and working
// bytes, through the typed fresh commit entry in a real checkout.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { ownedWork } from "./execution-increment-fresh-test-fixtures.mjs";

test("unowned staged content is preserved and refuses commit", async (t) => {
  const w = await ownedWork(t);
  writeFileSync(join(w.workspace, "human.txt"), "human index\n");
  await git(w.workspace, "add", "human.txt");
  const index = (await git(w.workspace, "ls-files", "--stage")).stdout;
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation.please(),
  });
  assert.equal(refused.operation, "staged ownership");
  assert.equal((await git(w.workspace, "ls-files", "--stage")).stdout, index);
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

test("content a preparation command stages outside the owned paths refuses commit and stays staged", async (t) => {
  const w = await ownedWork(t);
  writeFileSync(join(w.workspace, "human.txt"), "newly staged human bytes\n");
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .runningCommand("formatting", ["git", "add", "--", "human.txt"])
      .please(),
  });
  assert.equal(refused.operation, "staged ownership");
  assert.equal(
    (await git(w.workspace, "show", ":human.txt")).stdout,
    "newly staged human bytes\n",
  );
  assert.equal(
    (await git(w.workspace, "diff", "--cached", "--name-only")).stdout,
    "human.txt\n",
  );
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

test("a generator-created directory cannot broaden exact owned paths into undeclared descendants", async (t) => {
  const w = await ownedWork(t);
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .running(
        "generation",
        "fs.mkdirSync('generated-dir'); fs.writeFileSync('generated-dir/undeclared.txt', 'preserve these bytes\\n');",
      )
      .owning("work.txt", "generated-dir")
      .please(),
  });
  assert.equal(refused.operation, "staged ownership");
  assert.match(
    refused.error,
    /exact files rather than directory generated-dir/,
  );
  assert.equal(
    readFileSync(join(w.workspace, "generated-dir/undeclared.txt"), "utf8"),
    "preserve these bytes\n",
  );
  assert.equal((await git(w.workspace, "diff", "--cached")).stdout, "");
});

test("declared staged ownership commits the index bytes and leaves the same file's unstaged and untracked bytes", async (t) => {
  const w = await ownedWork(t);
  await git(w.workspace, "add", "work.txt");
  writeFileSync(
    join(w.workspace, "work.txt"),
    "owned work\nhuman unstaged same file\n",
  );
  writeFileSync(join(w.workspace, "human.txt"), "human untracked\n");
  const committed = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .owning()
      .withStaged("work.txt")
      .please(),
  });
  assert.equal(committed.ok, true, JSON.stringify(committed));
  assert.equal(
    (await git(w.workspace, "show", "HEAD:work.txt")).stdout,
    "owned work\n",
  );
  assert.equal(
    readFileSync(join(w.workspace, "work.txt"), "utf8"),
    "owned work\nhuman unstaged same file\n",
  );
  assert.equal(
    readFileSync(join(w.workspace, "human.txt"), "utf8"),
    "human untracked\n",
  );
});
