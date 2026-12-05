// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { planInstallation } from "../../src/install/open-dough-installation.mjs";
import { fixtureFiles } from "../support/fixture-observation.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

/** @param {import("node:test").TestContext} t */
function directory(t) {
  const path = realpathSync(mkdtempSync(join(tmpdir(), "install-payload-")));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

/** @param {{release: string, target: string}} fixture @param {string[]} options */
function install({ release, target }, ...options) {
  return spawnSync(
    "bash",
    [
      join(release, "install.sh"),
      "--target",
      target,
      "--source",
      release,
      ...options,
    ],
    { encoding: "utf8" },
  );
}

/** @param {string} platform */
function refusal(platform) {
  return {
    outcome: "refused",
    status: 1,
    message: `${platform}: existing managed installation is edited, partial, or unverifiable. Use --force to explicitly reinstall.`,
  };
}

test("ordinary installation plans both empty roots and skips only roots already current", (t) => {
  const { request } = makeMe.anInstallRelease.in(directory(t)).please();
  assert.deepEqual(planInstallation(request), {
    outcome: "planned",
    actions: ["install", "install"],
  });
  const current = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  rmSync(current.request.roots[1].root, { recursive: true });
  assert.deepEqual(planInstallation(current.request), {
    outcome: "planned",
    actions: ["skip", "install"],
  });
  assert.deepEqual(
    planInstallation({ ...current.request, mode: "replace-verified" }),
    { outcome: "planned", actions: ["skip", "replace"] },
  );
  assert.deepEqual(planInstallation({ ...current.request, mode: "forced" }), {
    outcome: "planned",
    actions: ["replace", "replace"],
  });
});

test("an edited Claude installation refuses before the empty first root is written", (t) => {
  const fixture = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  const { request, target } = fixture;
  rmSync(request.roots[0].root, { recursive: true });
  writeFileSync(
    join(request.roots[1].destination, "SKILL.md"),
    "Client edit.\n",
  );
  const before = fixtureFiles(target);
  assert.deepEqual(planInstallation(request), refusal("claude"));
  const result = install(fixture, "--platform", "claude");
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr.trim(), refusal("claude").message);
  assert.deepEqual(fixtureFiles(target), before);
});

test("a missing managed reference refuses an otherwise recorded installation", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  unlinkSync(join(request.roots[0].root, "dough-guide/references/notes.md"));
  assert.deepEqual(planInstallation(request), refusal("codex"));
});

test("matching payload bytes with a stale source or version still require explicit replacement", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  const source = join(request.roots[1].destination, "SOURCE");
  writeFileSync(source, "unverified source\n");
  assert.deepEqual(planInstallation(request), refusal("claude"));
  writeFileSync(source, `${request.recordedSource}\n`);
  writeFileSync(join(request.roots[1].destination, "VERSION"), "1.2.2\n");
  assert.deepEqual(planInstallation(request), refusal("claude"));
  assert.deepEqual(planInstallation({ ...request, mode: "replace-verified" }), {
    outcome: "planned",
    actions: ["skip", "replace"],
  });
});

for (const record of ["SOURCE", "VERSION"]) {
  test(`an unreadable ${record} reports the native read error for both refusal and verified replacement`, (t) => {
    const { request } = makeMe.anInstallRelease
      .withCurrentRoots()
      .in(directory(t))
      .please();
    const path = join(request.roots[0].destination, record);
    chmodSync(path, 0o200);
    const read = spawnSync("cat", [path], { encoding: "utf8" });
    assert.equal(read.status, 1, "the real record must be unreadable");
    assert.ok(read.stderr.includes(path));
    assert.deepEqual(planInstallation(request), {
      ...refusal("codex"),
      diagnostics: [read.stderr],
    });
    assert.deepEqual(
      planInstallation({ ...request, mode: "replace-verified" }),
      {
        outcome: "planned",
        actions: ["replace", "skip"],
        diagnostics: [read.stderr],
      },
    );
    assert.deepEqual(planInstallation({ ...request, mode: "forced" }), {
      outcome: "planned",
      actions: ["replace", "replace"],
    });
  });
}

test("record comparison checks both files exist and compares the source first", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  const source = join(request.roots[0].destination, "SOURCE");
  const version = join(request.roots[0].destination, "VERSION");
  chmodSync(source, 0o200);
  unlinkSync(version);
  assert.deepEqual(planInstallation(request), refusal("codex"));
  chmodSync(source, 0o600);
  writeFileSync(source, "Different source.\n");
  writeFileSync(version, request.version, { mode: 0o200 });
  assert.deepEqual(planInstallation(request), refusal("codex"));
});

test("an unrecorded managed skill refuses even when the updater directory is absent", (t) => {
  const { request } = makeMe.anInstallRelease.in(directory(t)).please();
  mkdirSync(join(request.roots[0].root, "dough-guide"), { recursive: true });
  writeFileSync(
    join(request.roots[0].root, "dough-guide/SKILL.md"),
    "My guide.\n",
  );
  assert.deepEqual(planInstallation(request), refusal("codex"));
});

test("current payload files keep their bytes and mtimes under an ordinary install", (t) => {
  const fixture = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  const { request } = fixture;
  const files = request.roots.flatMap(({ root }) =>
    request.managedFiles.map((file) => join(root, file)),
  );
  for (const file of files) utimesSync(file, 12345, 12345);
  const before = fixtureFiles(fixture.target);
  const result = install(fixture);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stdout.trim(),
    "codex: already current; left unwritten.\nclaude: already current; left unwritten.",
  );
  assert.deepEqual(fixtureFiles(fixture.target), before);
  for (const file of files) assert.equal(statSync(file).mtimeMs, 12345000);
});

test("forced replacement restores both roots, preserving client files and managed modes", (t) => {
  const fixture = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory(t))
    .please();
  const { request, target } = fixture;
  for (const { root } of request.roots) {
    const managed = join(root, "dough-guide/SKILL.md");
    writeFileSync(managed, "Client guide.\n");
    chmodSync(managed, 0o751);
    unlinkSync(join(root, "dough-guide/references/notes.md"));
  }
  const localFiles = [
    join(target, ".planning/open-dough.json"),
    join(request.roots[0].root, "unrelated/SKILL.md"),
    join(request.roots[0].destination, "LOCAL.md"),
    join(request.roots[1].root, "dough-guide/LOCAL.md"),
  ];
  for (const path of localFiles) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `Keep ${path}`);
  }
  const result = install(fixture, "--force");
  assert.equal(result.status, 0, result.stderr);
  for (const { root, destination } of request.roots) {
    for (const file of request.managedFiles) {
      assert.deepEqual(
        readFileSync(join(root, file)),
        readFileSync(join(request.skills, file)),
      );
    }
    assert.equal(
      statSync(join(root, "dough-guide/SKILL.md")).mode & 0o777,
      0o751,
    );
    assert.equal(
      readFileSync(join(destination, "SOURCE"), "utf8"),
      `${fixture.release}\n`,
    );
    assert.equal(readFileSync(join(destination, "VERSION"), "utf8"), "1.2.3\n");
  }
  for (const path of localFiles)
    assert.equal(readFileSync(path, "utf8"), `Keep ${path}`);
});
