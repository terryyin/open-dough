// Resolved ordinary/assigned authorship contracts survive the guarded entry.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { configureAgentAuthorship } from "../../../src/skills/dough-execute-plan/scripts/workspace-agent-authorship.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { slicePlan } from "./story-obligations-test-fixtures.mjs";
import {
  localFixture,
  ownedWork,
} from "./execution-increment-fresh-test-fixtures.mjs";

const agent = { agent: "Yui-chan", email: "yui-chan@example.org" };
const trailer = "Co-Authored-By: Model <model@example.test>";

test("resolved ordinary Git contract stays ordinary even when the checkout has configured agent authorship", async (t) => {
  const w = await ownedWork(t);
  await configureAgentAuthorship(w.workspace, agent);
  const committed = await commitPreparedExecutionIncrement({
    ...w.request,
    message: `Guarded work\n\n${trailer}\n`,
    preparation: makeMe.aFreshPreparation.please(),
  });
  assert.equal(committed.ok, true, JSON.stringify(committed));
  assert.equal(committed.agent, undefined);
  const message = (await git(w.workspace, "log", "-1", "--format=%B")).stdout;
  assert.equal(message.match(/co-authored-by:/gi).length, 1);
});

test("an agent commit without its assigned workspace refuses rather than falling back to ordinary Git", async (t) => {
  const w = await ownedWork(t);
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation.committedBy("agent").please(),
  });
  assert.equal(refused.status, "no-workspace-agent");
  assert.equal(refused.operation, "commit");
  assert.equal(
    (await git(w.workspace, "show", ":work.txt")).stdout,
    "owned work\n",
  );
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

test("successful planned preparation runs in order and delegates assigned-workspace authorship to agentCommit", async (t) => {
  const f = await localFixture(t);
  await git(f.workspace, "config", "user.name", "Dana Developer");
  await git(f.workspace, "config", "user.email", "dana@example.test");
  await configureAgentAuthorship(f.workspace, agent);
  const plan = slicePlan("");
  await f.commitPlan(plan);
  writeFileSync(join(f.workspace, "PLAN.md"), `${plan}\n## Accepted proof\n`);
  const p = makeMe.aFreshPreparation
    .loggingTo(f.operations)
    .running("generation", "fs.writeFileSync('generated.txt', 'generated\\n');")
    .running("formatting")
    .running("summary", "fs.writeFileSync('summary.txt', 'summary\\n');")
    .plannedIn()
    .committedBy("agent")
    .owning("work.txt", "PLAN.md", "generated.txt", "summary.txt")
    .please();
  const { code, result } = await f.fresh(p);
  assert.equal(code, 0, JSON.stringify(result));
  assert.equal(result.commit.sha, await revParse(f.workspace, "HEAD"));
  assert.equal(result.commit.agent, "Yui-chan");
  assert.equal(
    readFileSync(f.operations, "utf8"),
    "generation\nformatting\nsummary\n",
  );
  assert.equal(readFileSync(f.hookLog, "utf8"), "commit\n");
  assert.equal(
    (
      await git(f.workspace, "log", "-1", "--format=%an <%ae>|%cn <%ce>")
    ).stdout.trim(),
    "Yui-chan <yui-chan@example.org>|Dana Developer <dana@example.test>",
  );
  const message = (await git(f.workspace, "log", "-1", "--format=%B")).stdout;
  assert.equal(
    message.match(/Co-authored-by: Dana Developer <dana@example.test>/gi)
      .length,
    1,
  );
  assert.match(message, new RegExp(trailer));
  const committedPlan = (await git(f.workspace, "show", "HEAD:PLAN.md")).stdout;
  assert.match(committedPlan, /Accepted proof/);
  assert.match(committedPlan, /### 4\. Work 4\nType: Behavior\nStatus: done/);
  assert.equal(
    (await git(f.workspace, "show", "HEAD:generated.txt")).stdout,
    "generated\n",
  );
  assert.equal(
    (await git(f.workspace, "show", "HEAD:summary.txt")).stdout,
    "summary\n",
  );
  assert.equal(existsSync(f.storage), false);
});
