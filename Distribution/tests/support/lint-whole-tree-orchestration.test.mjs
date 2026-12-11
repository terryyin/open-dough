import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  committedLintFixture,
  toollessEnv,
  write,
} from "./lint-runner-fixture.mjs";
import { makeMe } from "./makeMe.mjs";

const tools = ["eslint", "prettier", "shellcheck", "shfmt"];

function shellCheckProcessProbe(bin) {
  const probe = join(bin, "shellcheck-processes.mjs");
  write(
    probe,
    `import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import os from "node:os";

os.availableParallelism = () => 2;
const spawn = childProcess.spawn;
let active = 0;
let peak = 0;
childProcess.spawn = (command, ...args) => {
  const child = spawn(command, ...args);
  if (command === "shellcheck") {
    active += 1;
    peak = Math.max(peak, active);
    child.once("close", () => { active -= 1; });
  }
  return child;
};
syncBuiltinESMExports();
process.once("exit", () => console.log("Peak ShellCheck processes: " + peak));
`,
  );
  return probe;
}

async function wholeTreeRun(
  t,
  { failTool, missingTool, observeShellCheck = false } = {},
) {
  const fixture = await committedLintFixture(
    t,
    makeMe.aRepository
      .withRevision("whole tree", {
        backlog: null,
        files: {
          "src/second.json": '{ "second": 2 }\n',
          "scripts/first.sh": "#!/bin/sh\nexit 0\n",
          "scripts/second with space.sh": "#!/bin/sh\nexit 0\n",
          "scripts/third.sh": "#!/bin/sh\nexit 0\n",
        },
      })
      .please(),
    { dependencies: false },
  );
  const environment = toollessEnv(t);
  write(join(fixture, "src/first.mjs"), "export const first = 1;\n");
  const calls = join(environment.PATH, "calls");
  mkdirSync(calls);
  for (const tool of tools) {
    if (tool === missingTool) continue;
    const executable = join(environment.PATH, tool);
    // Substitute only the external tool boundary. The repository's real Git
    // discovery and lint orchestration run unchanged.
    write(
      executable,
      `#!/bin/sh
tool=${tool}
# A separate NUL-delimited record per invocation preserves every argument
# without concurrent append races or booting another Node interpreter.
printf '%s\\0' "$tool" "$@" > "$LINT_CALLS/$tool-$$"
if [ "$LINT_FAIL_TOOL" = "$tool" ]; then
  printf '%s\\n' "$tool: deliberate finding" >&2
  exit 1
fi
`,
    );
    chmodSync(executable, 0o755);
  }
  const nodeOptions = observeShellCheck
    ? ["--import", shellCheckProcessProbe(environment.PATH)]
    : [];
  const result = spawnSync("node", [...nodeOptions, "scripts/lint.mjs"], {
    cwd: fixture,
    env: { ...environment, LINT_CALLS: calls, LINT_FAIL_TOOL: failTool ?? "" },
    encoding: "utf8",
  });
  return {
    status: result.status,
    output: result.stdout + result.stderr,
    calls: readdirSync(calls).map((file) => {
      const [tool, ...args] = readFileSync(join(calls, file), "utf8")
        .split("\0")
        .slice(0, -1);
      return { tool, args };
    }),
  };
}

test("whole-tree lint retains file coverage and ShellCheck context without restarting shfmt", async (t) => {
  const result = await wholeTreeRun(t);
  assert.equal(result.status, 0, result.output);
  for (const tool of tools) {
    const calls = result.calls.filter((call) => call.tool === tool);
    if (tool === "shellcheck") {
      assert.deepEqual(calls.map(({ args }) => args).sort(), [
        ["--", "scripts/first.sh"],
        ["--", "scripts/second with space.sh"],
        ["--", "scripts/third.sh"],
      ]);
      continue;
    }
    assert.equal(calls.length, 1, `${tool} must not restart for each source`);
    const [{ args }] = calls;
    const files = args.slice(args.indexOf("--") + 1);
    if (tool === "shfmt") {
      assert.deepEqual(files, [
        "scripts/first.sh",
        "scripts/second with space.sh",
        "scripts/third.sh",
      ]);
    } else {
      assert.ok(files.includes("src/first.mjs"), `${tool} checks the script`);
      if (tool === "prettier") {
        assert.ok(
          files.includes("src/second.json"),
          "Prettier checks JSON too",
        );
      }
    }
  }
});

test("whole-tree lint overlaps ShellCheck processes up to the available parallelism", async (t) => {
  const result = await wholeTreeRun(t, { observeShellCheck: true });
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /^Peak ShellCheck processes: 2$/m);
});

for (const tool of tools) {
  test(`whole-tree lint retains a ${tool} failure while completing all checks`, async (t) => {
    const result = await wholeTreeRun(t, { failTool: tool });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, new RegExp(`${tool}: deliberate finding`));
    assert.match(result.output, /Lint failed/);
    assert.deepEqual(
      [...new Set(result.calls.map((call) => call.tool))].sort(),
      [...tools].sort(),
    );
  });
}

test("a missing full-tree tool fails with its diagnostic after other checks complete", async (t) => {
  const result = await wholeTreeRun(t, { missingTool: "eslint" });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /eslint: not found on PATH[\s\S]*npm ci/);
  assert.deepEqual(
    [...new Set(result.calls.map((call) => call.tool))].sort(),
    ["prettier", "shellcheck", "shfmt"].sort(),
  );
});
