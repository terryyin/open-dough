// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compareReleasePayload } from "../../src/install/open-dough-payload-comparison.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";
import { releaseFiles } from "../support/revision-release-files.mjs";

const skills = "Distribution/src/skills";
const core = "dough-update/SKILL.md";
const reference = "dough-guide/references/notes.md";
const added = "dough-znew/SKILL.md";
const retired = "dough-retired/SKILL.md";
const previousBytes = {
  [core]: "Historical updater.\n",
  [reference]: "Historical reference.\n",
};
const newBytes = "Not yet managed.\n";
const matched = { outcome: "matched" };
/** @param {string} path */
const different = (path) => ({ outcome: "different", path });

/** @param {string} root @param {Readonly<Record<string, string | Buffer>>} files */
function materialize(root, files) {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    utimesSync(file, 12345, 12345);
  }
}

/** @param {string} directory */
function snapshot(directory) {
  return [".", ...readdirSync(directory, { recursive: true, encoding: "utf8" })]
    .sort()
    .map((path) => {
      const file = join(directory, path);
      const state = statSync(file);
      const bytes = state.isFile() ? readFileSync(file) : null;
      return [path, state.mode, state.mtimeMs, bytes];
    });
}

/**
 * @param {import("node:test").TestContext} t
 * @param {"grouped" | "inline" | "directory"} [declaration]
 * @param {"absent" | "withheld" | "declared"} [newPath]
 */
function comparisonFixture(t, declaration = "grouped", newPath = "absent") {
  const temporary = mkdtempSync(join(tmpdir(), "payload-comparison-"));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));
  const candidate = join(temporary, "candidate");
  const historical = join(temporary, "historical");
  const target = join(temporary, "client project");
  const candidateRelease = makeMe.aRelease
    .with({
      version: "0.2.0",
      marker: "candidate",
      taggedAt: "2026-10-01T00:00:00",
      payload: {
        [core]: "New updater.\n",
        [reference]: "New reference.\n",
        [added]: "New skill.\n",
      },
    })
    .please();
  materialize(candidate, releaseFiles({}, candidateRelease));
  const historicalRelease = makeMe.aRelease
    .with({
      version: "0.1.0",
      marker: "historical",
      taggedAt: "2026-09-01T00:00:00",
      declaration,
      payload: {
        ...previousBytes,
        [retired]: "Previously delivered.\n",
        ...(newPath !== "absent" && { [added]: newBytes }),
      },
      withheld: newPath === "withheld" ? ["dough-znew/"] : [],
    })
    .please();
  materialize(historical, releaseFiles({}, historicalRelease));
  const agents = join(target, ".agents/skills");
  const claude = join(target, ".claude/skills");
  for (const root of [agents, claude])
    materialize(root, {
      ...previousBytes,
      [retired]: "Edited but outside candidate payload.\n",
      "dough-update/SOURCE": historical,
      "dough-update/VERSION": "0.1.0\n",
    });
  return { candidate, historical, target, agents, claude };
}

/** @param {ReturnType<typeof comparisonFixture>} fixture @param {string} root @param {unknown} expected */
function verify({ candidate, historical, target }, root, expected) {
  const before = snapshot(target);
  const result = compareReleasePayload(candidate, historical, root);
  assert.deepEqual(snapshot(target), before, "comparison must not write");
  assert.deepEqual(result, expected);
}

for (const format of /** @type {const} */ (["grouped", "directory"])) {
  test(`${format} historical delivery matches both roots, ignoring retired paths and absent new paths`, (t) => {
    const fixture = comparisonFixture(t, format);
    for (const root of [fixture.agents, fixture.claude])
      verify(fixture, root, matched);
  });
}

for (const [format, native, path] of /** @type {const} */ ([
  ["grouped", "agents", core],
  ["inline", "agents", core],
  ["directory", "claude", reference],
])) {
  test(`${format} historical edit refuses at ${native}; restored bytes match`, (t) => {
    const newPath = format === "inline" ? "withheld" : "absent";
    const fixture = comparisonFixture(t, format, newPath);
    const root = fixture[native];
    writeFileSync(join(root, path), "Client edit.\n");
    verify(fixture, root, different(path));
    writeFileSync(join(root, path), previousBytes[path]);
    verify(fixture, root, matched);
  });
}

for (const shape of ["missing file", "directory", "missing root"]) {
  test(`${shape} in a delivered Claude path refuses`, (t) => {
    const fixture = comparisonFixture(t);
    const file = join(fixture.claude, reference);
    const removed = shape === "missing root" ? fixture.claude : file;
    rmSync(removed, { recursive: true });
    if (shape === "directory") mkdirSync(file);
    verify(fixture, fixture.claude, different(reference));
  });
}

test("a declared path absent from historical source is new: collision refuses, absence matches", (t) => {
  const fixture = comparisonFixture(t, "grouped", "declared");
  rmSync(join(fixture.historical, skills, added));
  materialize(fixture.agents, { [added]: "Client skill.\n" });
  verify(fixture, fixture.agents, different(added));
  rmSync(join(fixture.agents, added));
  verify(fixture, fixture.agents, matched);
});

test("inline list withholds present source bytes; absent new path matches", (t) => {
  const fixture = comparisonFixture(t, "inline", "withheld");
  verify(fixture, fixture.agents, matched);
});

test("historical bytes withheld by an inline list are still a collision if present locally", (t) => {
  const fixture = comparisonFixture(t, "inline", "withheld");
  materialize(fixture.agents, { [added]: newBytes });
  verify(fixture, fixture.agents, different(added));
});

test("reports the first candidate-order mismatch even before a later new-path collision", (t) => {
  const fixture = comparisonFixture(t, "inline", "withheld");
  writeFileSync(join(fixture.agents, reference), "First edit.\n");
  writeFileSync(join(fixture.agents, core), "Second edit.\n");
  materialize(fixture.agents, { [added]: newBytes });
  verify(fixture, fixture.agents, different(reference));
});

for (const kind of ["missing", "malformed"]) {
  test(`${kind} historical declaration refuses even for an empty root`, (t) => {
    const fixture = comparisonFixture(t, "inline");
    const installer = join(fixture.historical, "install.sh");
    rmSync(installer);
    if (kind === "malformed")
      writeFileSync(installer, "managed_files=(\n  dough-update/SKILL.md\n");
    rmSync(fixture.agents, { recursive: true });
    mkdirSync(fixture.agents);
    const message = `Cannot read managed payload declaration: ${installer}`;
    verify(fixture, fixture.agents, {
      outcome: "unreadable",
      issues: [{ kind: "message", message }],
    });
  });
}

for (const release of /** @type {const} */ (["candidate", "historical"])) {
  test(`invalid directory ${release} names its offending entry`, (t) => {
    const fixture = comparisonFixture(t, "directory");
    const path = "dough-update/linked.md";
    symlinkSync("SKILL.md", join(fixture[release], skills, path));
    verify(fixture, fixture.claude, {
      outcome: "unreadable",
      issues: [{ kind: "symlink", path }],
    });
  });
}

test("public Bash 3.2 comparator uses its tiny candidate source, names root/path and refusal diagnostics, and writes nothing", (t) => {
  const fixture = comparisonFixture(t, "inline", "withheld");
  const { candidate, historical, target, agents } = fixture;
  const helper = join(
    candidate,
    "Distribution/src/install/open-dough-release.sh",
  );
  const args = [
    helper,
    "compare-payload",
    join(agents, "dough-update"),
    historical,
  ];
  const run = () => {
    const before = snapshot(target);
    const result = spawnSync("/bin/bash", args, { encoding: "utf8" });
    assert.deepEqual(snapshot(target), before);
    return [result.status, result.stdout, result.stderr];
  };
  assert.deepEqual(run(), [0, "", ""]);
  materialize(agents, { [added]: newBytes });
  const mismatch = `Managed payload mismatch: ${agents} ${added}\n`;
  assert.deepEqual(run(), [1, "", mismatch]);
  const installer = join(historical, "install.sh");
  rmSync(installer);
  const unreadable = `Cannot read managed payload declaration: ${installer}\n`;
  assert.deepEqual(run(), [1, "", unreadable]);
  writeFileSync(installer, "open_dough_payload_format=directory\n");
  symlinkSync("SKILL.md", join(historical, skills, "dough-update/linked.md"));
  const illegal = "Unsafe shipped entry (symlink): dough-update/linked.md\n";
  assert.deepEqual(run(), [1, "", illegal]);
});
