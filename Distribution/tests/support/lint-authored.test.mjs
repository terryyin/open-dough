import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import {
  changedPaths,
  committedLintFixture,
  env,
  snapshot,
  toollessEnv,
  violation,
  write,
} from "./lint-runner-fixture.mjs";
import { makeMe } from "./makeMe.mjs";

// ESLint cannot fix this rule, so the formatter would refuse it.
const returnAssign =
  "let y;\nexport const f = (x) => (y = x);\nexport { y };\n";
const unformatted = "export const   spaced = [1,2];\n";
// Fixable only through object-shorthand, beside a callback whose types a fix
// preview once misread on the line after the fix.
const shorthandProbe = `const run = async (): Promise<number> => Promise.resolve(1);
const value = 1;
export const shape = { value: value };
export const start = (): void => {
  setTimeout(() => {
    void run();
  }, 0);
};
`;
// ESLint cannot fix this type-aware rule.
const unsafeAssignment = 'export const parsed: number = JSON.parse("1");\n';
// The leaf project ESLint assigns to dashboard/ TypeScript sources.
const dashboardProject =
  '{"compilerOptions":{"strict":true,"module":"esnext","target":"esnext","types":[],"lib":["es2023","dom"],"moduleResolution":"bundler","noEmit":true},"include":["server"]}\n';

function lintAuthored(cwd, { environment = env, flags = [] } = {}) {
  const result = spawnSync(
    "node",
    ["scripts/lint.mjs", "--authored", ...flags],
    { cwd, env: environment, encoding: "utf8" },
  );
  return { status: result.status, output: result.stdout + result.stderr };
}

// A committed repository running this repository's lint runner, holding clean
// source and a non-fixable finding outside any later change.
function authoredFixture(t) {
  return committedLintFixture(
    t,
    makeMe.aRepository
      .withRevision("fixture", {
        backlog: null,
        files: {
          "src/ok.mjs": "export const ok = 1;\n",
          "src/committed.mjs": returnAssign,
          "dashboard/tsconfig.node.json": dashboardProject,
          "dashboard/server/ok.ts": "export const ok = 1;\n",
        },
      })
      .please(),
  );
}

test("authored lint fails on a new file's finding the formatter cannot fix", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "src/new.mjs"), returnAssign);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /src\/new\.mjs[\s\S]*no-return-assign/);
});

test("authored lint lists a dashboard file's fixable finding and passes", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "dashboard/server/probe.ts"), shorthandProbe);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
  assert.match(
    result.output,
    /dashboard\/server\/probe\.ts[\s\S]*object-shorthand/,
  );
  assert.doesNotMatch(result.output, /no-unsafe|TypeError/);
});

test("authored lint fails on a dashboard file's type-aware finding", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "dashboard/server/parsed.ts"), unsafeAssignment);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 1, result.output);
  assert.match(
    result.output,
    /dashboard\/server\/parsed\.ts[\s\S]*no-unsafe-assignment/,
  );
});

test("authored lint passes fixable and unformatted changes without writing", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "src/ok.mjs"), violation);
  write(join(fixture, "src/spaced.mjs"), unformatted);
  const before = snapshot(fixture);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
  assert.deepEqual(changedPaths(before, snapshot(fixture)), []);
});

test("authored lint checks only the change set", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "src/ok.mjs"), "export const ok = 2;\n");

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
  assert.doesNotMatch(result.output, /committed\.mjs/);
});

test("authored lint passes a clean tree without any linter installed", async (t) => {
  const fixture = await authoredFixture(t);

  const result = lintAuthored(fixture, { environment: toollessEnv(t) });

  assert.equal(result.status, 0, result.output);
});

test("authored lint refuses to fix or check staged paths", async (t) => {
  const fixture = await authoredFixture(t);

  for (const flag of ["--fix", "--staged"]) {
    const result = lintAuthored(fixture, { flags: [flag] });
    assert.equal(result.status, 2, `${flag}: ${result.output}`);
  }
});
