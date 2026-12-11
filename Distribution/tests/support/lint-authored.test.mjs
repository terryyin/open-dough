import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { collectAuthoredFindings } from "../../../scripts/lint-eslint.mjs";
import { selectLintFiles } from "../../../scripts/lint-file-selection.mjs";
import {
  changedPaths,
  env,
  gitOk,
  snapshot,
  toollessEnv,
  violation,
  write,
} from "./lint-runner-fixture.mjs";
import {
  fixtureModule,
  hookFixture,
  required,
  stage,
} from "./pre-commit-hook-fixture.mjs";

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

// A committed repository running this repository's lint runner and the
// hook's typechecks, holding clean source and a non-fixable finding outside
// any later change.
function authoredFixture(t) {
  return hookFixture(t, {
    files: {
      "src/committed.mjs": returnAssign,
      "dashboard/tsconfig.node.json": dashboardProject,
      "dashboard/server/ok.ts": "export const ok = 1;\n",
    },
  });
}

test("authored lint fails on a new file's finding the formatter cannot fix", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "src/new.mjs"), returnAssign);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /src\/new\.mjs[\s\S]*no-return-assign/);
});

test("authored lint passes fixable and unformatted changes without writing", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "src/ok.mjs"), violation);
  write(join(fixture, "src/spaced.mjs"), unformatted);
  const before = snapshot(fixture);

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
  assert.match(
    result.output,
    /npm run format will fix:[\s\S]*src\/ok\.mjs[\s\S]*no-var/,
  );
  assert.deepEqual(changedPaths(before, snapshot(fixture)), []);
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

test("authored lint fails on a script source's type error with its diagnostic", async (t) => {
  const fixture = await hookFixture(t);
  write(
    join(fixture, "src/wrong.ts"),
    'const double = (n: number) => n * 2;\n\nexport const wrong = double("two");\n',
  );

  const result = lintAuthored(fixture);

  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /src\/wrong\.ts\(\d+,\d+\): error TS2345/);
});

test("authored lint runs no typecheck without a script source", async (t) => {
  const fixture = await hookFixture(t);
  stage(fixture, fixtureModule, required);
  gitOk(fixture, "commit", "--no-verify", "-qm", "break the consumer");
  write(join(fixture, "notes.md"), "# Notes\n");

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
});

test("authored lint passes a clean script change through the typechecks", async (t) => {
  const fixture = await hookFixture(t);
  write(join(fixture, "src/ok.mjs"), "export const ok = 2;\n");

  const result = lintAuthored(fixture);

  assert.equal(result.status, 0, result.output);
});

async function authoredFindings(fixture) {
  const { eslintFiles } = await selectLintFiles(fixture, "changed");
  return collectAuthoredFindings(eslintFiles, { cwd: fixture, env });
}

test("authored findings list a dashboard file's fixable finding without introducing a type error", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "dashboard/server/probe.ts"), shorthandProbe);

  const findings = await authoredFindings(fixture);

  assert.equal(findings.failed, false);
  assert.ok(
    !findings.fixable.some(({ ruleId }) => ruleId.includes("no-unsafe")),
  );
  assert.ok(
    findings.fixable.some(
      ({ filePath, ruleId }) =>
        filePath.endsWith("dashboard/server/probe.ts") &&
        ruleId === "object-shorthand",
    ),
  );
});

test("authored findings refuse a dashboard file's type-aware finding", async (t) => {
  const fixture = await authoredFixture(t);
  write(join(fixture, "dashboard/server/parsed.ts"), unsafeAssignment);

  const findings = await authoredFindings(fixture);

  assert.equal(findings.failed, true);
  assert.ok(
    findings.refused.some(
      ({ filePath, ruleId }) =>
        filePath.endsWith("dashboard/server/parsed.ts") &&
        ruleId === "@typescript-eslint/no-unsafe-assignment",
    ),
  );
});
