import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { makeMe } from "./makeMe.mjs";
import {
  occurrences,
  projectFile,
  run,
  scratchProject,
} from "./product-backlog-fixture.mjs";
import { checkoutOf } from "./product-backlog-git-fixture.mjs";
import {
  correction,
  correctionPlan,
  correctionRelative,
  planningFile,
  readState,
  recordArgs,
} from "./story-state-fixture.mjs";

const path = "backend/src/test/NoteRealmServiceTest.java";
const filename = "NoteRealmServiceTest.java";
const stem = "NoteRealmServiceTest";
const oversized = "x\n".repeat(269);

function projectWithTrackedTest(t, additionalFiles = {}) {
  const files = { [path]: oversized, ...additionalFiles };
  return checkoutOf(
    t,
    makeMe.aRepository.withRevision("test", { files }).please(),
  );
}

async function recordReady(project, body, environment) {
  projectFile(project, correctionRelative, correctionPlan() + body);
  const { basis } = await readState(project, correction);
  return run(
    project,
    recordArgs(correction, {
      refinement: "refined",
      approach: "planned",
      plan: "PLAN.md",
      assessment: "ready",
      expectedBasis: basis,
    }),
    environment,
  );
}

for (const [name, entry] of [
  [stem, filename],
  [filename, path],
  [path, stem],
]) {
  test(`ready requires an entry for ${name} and accepts ${entry}`, async (t) => {
    const project = await projectWithTrackedTest(t);
    const table = `| Proof |\n| --- |\n| \`${name}\` |`;
    const refusal = await recordReady(project, table);
    assert.notEqual(refusal.code, 0);
    assert.ok(refusal.stderr.includes(`${path} (269 lines)`), refusal.stderr);

    const result = await recordReady(
      project,
      `${table}\n\n## File sizes\n- \`${entry}\` — no slice edits it.`,
    );
    assert.equal(result.code, 0, result.stderr);
    assert.equal(
      (await readState(project, correction)).assessment.status,
      "ready",
    );
  });
}

test("ready ignores ambiguous or unmatched short names", async (t) => {
  const project = await projectWithTrackedTest(t, {
    [`other/${filename}`]: oversized,
  });
  projectFile(project, "../src/untracked.js", oversized);
  const result = await recordReady(
    project,
    `Read \`${stem}\`, \`${filename}\`, \`missing.js\` and \`untracked.js\`.`,
  );
  assert.equal(result.code, 0, result.stderr);
});

test("a path still identifies a file when its name is ambiguous", async (t) => {
  const project = await projectWithTrackedTest(t, {
    [`other/${filename}`]: oversized,
  });
  const refusal = await recordReady(project, `Edit \`${path}\`.`);
  assert.notEqual(refusal.code, 0);
  assert.ok(refusal.stderr.includes(`${path} (269 lines)`), refusal.stderr);
  assert.doesNotMatch(refusal.stderr, /other\//);
});

test("a link and multiple code spans identify one file", async (t) => {
  const project = await projectWithTrackedTest(t);
  const body = `Read [test](../../../${path}), \`${stem}\` and \`${path}\`.`;
  const refusal = await recordReady(project, body);
  assert.notEqual(refusal.code, 0);
  assert.equal(occurrences(refusal.stderr, path), 1);
  const result = await recordReady(
    project,
    `${body}\n\n## File sizes\n- \`${filename}\` — no slice edits it.`,
  );
  assert.equal(result.code, 0, result.stderr);
});

test("outside Git a code span alone does not name a file", async (t) => {
  const project = scratchProject(t);
  projectFile(project, `../${path}`, oversized);
  const result = await recordReady(project, `Edit \`${path}\`.`);
  assert.equal(result.code, 0, result.stderr);
});

test("an unreadable Git index refuses ready without writing the home", async (t) => {
  const project = await projectWithTrackedTest(t);
  const body = `Edit \`${stem}\`.`;
  const environment = {
    GIT_INDEX_FILE: projectFile(project, "broken-index", "bad"),
  };
  const git = spawnSync("git", ["ls-files"], {
    cwd: project.directory,
    env: { ...process.env, ...environment },
    encoding: "utf8",
  });
  const diagnostic = git.stderr.trim();
  assert.ok(diagnostic);

  const refused = await recordReady(project, body, environment);
  assert.equal(refused.code, 1, refused.stderr);
  assert.match(refused.stderr, /Cannot record ready.*git ls-files/);
  assert.ok(refused.stderr.includes(diagnostic), refused.stderr);
  assert.match(refused.stderr, /Nothing was written/);
  assert.equal(
    planningFile(project, correctionRelative),
    correctionPlan() + body,
  );
});
