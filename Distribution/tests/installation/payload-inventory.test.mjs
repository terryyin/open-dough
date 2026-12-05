// @ts-check
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import {
  readReleasePayload,
  readShippedDirectory,
} from "../../src/install/open-dough-payload-inventory.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";
import { releaseFiles } from "../support/revision-release-files.mjs";

/**
 * @param {import("node:test").TestContext} t
 * @param {"directory" | "grouped"} declaration
 */
function releaseDirectory(t, declaration = "directory") {
  const root = mkdtempSync(join(tmpdir(), "payload-inventory-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skills = join(root, "Distribution/src/skills");
  const release = makeMe.aRelease
    .with({
      version: "0.1.2",
      taggedAt: "2026-09-08T00:00:00",
      marker: "inventory",
      declaration,
      payload: {
        "dough-update/SKILL.md": "Release guidance.\n",
        "dough-example/references/nested/guide.md": "Nested guidance.\n",
        "dough-example/runtime/helper.mjs": "export {}\n",
      },
    })
    .please();
  for (const [path, content] of Object.entries(releaseFiles({}, release))) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return { root, skills };
}

test("directory membership includes nested references and runtime files, not Proposed or empty directories", (t) => {
  const { root, skills } = releaseDirectory(t);
  mkdirSync(join(root, "Distribution/proposed/dough-draft"), {
    recursive: true,
  });
  writeFileSync(
    join(root, "Distribution/proposed/dough-draft/SKILL.md"),
    "Draft",
  );
  mkdirSync(join(skills, "empty"));
  assert.deepEqual(readReleasePayload(root), {
    outcome: "read",
    paths: [
      "dough-example/references/nested/guide.md",
      "dough-example/runtime/helper.mjs",
      "dough-update/SKILL.md",
    ],
  });
});

test("an unmarked historical release reads declaration order rather than source-tree membership", (t) => {
  const { root, skills } = releaseDirectory(t, "grouped");
  writeFileSync(join(skills, "dough-update/unshipped.md"), "Not declared");
  appendFileSync(
    join(root, "install.sh"),
    "# open_dough_payload_format=directory\n",
  );
  assert.deepEqual(readReleasePayload(root), {
    outcome: "read",
    paths: [
      "dough-update/SKILL.md",
      "dough-example/references/nested/guide.md",
      "dough-example/runtime/helper.mjs",
    ],
  });
});

test("release preflight reads a shipped directory independently of the installer marker", (t) => {
  const { root } = releaseDirectory(t);
  rmSync(join(root, "install.sh"));
  assert.deepEqual(readShippedDirectory(root), {
    outcome: "read",
    paths: [
      "dough-example/references/nested/guide.md",
      "dough-example/runtime/helper.mjs",
      "dough-update/SKILL.md",
    ],
  });
  assert.deepEqual(readReleasePayload(root), {
    outcome: "unreadable",
    issues: [
      {
        kind: "message",
        message: `Cannot read managed payload declaration: ${join(root, "install.sh")}`,
      },
    ],
  });
});

for (const path of [
  "dough-update/update.test.mjs",
  "dough-update/update.spec.mjs",
  "dough-update/release-FiXtUrE.json",
]) {
  test(`refuses test material at ${path}`, (t) => {
    const { root, skills } = releaseDirectory(t);
    writeFileSync(join(skills, path), "Test material");
    assert.deepEqual(readReleasePayload(root), {
      outcome: "unreadable",
      issues: [{ kind: "test-material", path }],
    });
  });
}

test("names the fixtures directory and the test material it contains", (t) => {
  const { root, skills } = releaseDirectory(t);
  const fixture = "dough-update/FiXtUrEs";
  mkdirSync(join(skills, fixture));
  writeFileSync(join(skills, fixture, "case.json"), "{}");
  assert.deepEqual(readReleasePayload(root), {
    outcome: "unreadable",
    issues: [
      { kind: "test-material", path: fixture },
      { kind: "test-material", path: `${fixture}/case.json` },
    ],
  });
});

test("accepts fixture-builders guidance and an ordinary file named fixtures", (t) => {
  const { root, skills } = releaseDirectory(t);
  for (const name of ["fixture-builders.md", "fixtures"])
    writeFileSync(join(skills, "dough-update", name), "Guidance");
  assert.deepEqual(readReleasePayload(root), {
    outcome: "read",
    paths: [
      "dough-example/references/nested/guide.md",
      "dough-example/runtime/helper.mjs",
      "dough-update/SKILL.md",
      "dough-update/fixture-builders.md",
      "dough-update/fixtures",
    ],
  });
});

test("refuses a symlink, including when it targets an otherwise delivered file", (t) => {
  const { root, skills } = releaseDirectory(t);
  symlinkSync("SKILL.md", join(skills, "dough-update/alias.md"));
  assert.deepEqual(readReleasePayload(root), {
    outcome: "unreadable",
    issues: [{ kind: "symlink", path: "dough-update/alias.md" }],
  });
});

for (const path of [
  "dough-update/two\nlines.md",
  "dough-update/trailing\n",
  "dough-update/-option.md",
]) {
  test(`refuses an unsafe path name ${JSON.stringify(path)}`, (t) => {
    const { root, skills } = releaseDirectory(t);
    writeFileSync(join(skills, path), "Unsafe path");
    assert.deepEqual(readReleasePayload(root), {
      outcome: "unreadable",
      issues: [{ kind: "path-name", path }],
    });
  });
}

test("refuses a filesystem entry that is neither directory nor file", (t) => {
  const { root, skills } = releaseDirectory(t);
  execFileSync("mkfifo", [join(skills, "dough-update/pipe")]);
  assert.deepEqual(readReleasePayload(root), {
    outcome: "unreadable",
    issues: [{ kind: "entry-type", path: "dough-update/pipe" }],
  });
});

for (const unsafeRoot of ["missing", "symlinked"]) {
  test(`refuses a ${unsafeRoot} shipped directory`, (t) => {
    const { root, skills } = releaseDirectory(t);
    rmSync(skills, { recursive: true });
    if (unsafeRoot === "symlinked") symlinkSync(dirname(skills), skills, "dir");
    assert.deepEqual(readReleasePayload(root), {
      outcome: "unreadable",
      issues: [
        {
          kind: "message",
          message: `Shipped directory is missing or unsafe: ${skills}`,
        },
      ],
    });
  });
}

test("the Bash 3.2 inventory adapter reads an aliased release directory", (t) => {
  const { root } = releaseDirectory(t);
  const alias = join(root, "release-tools");
  symlinkSync(join(root, "Distribution/src/install"), alias, "dir");
  const paths = execFileSync(
    "/bin/bash",
    [
      "-c",
      'source "$1"; read_release_payload "$2"',
      "payload-inventory",
      join(alias, "open-dough-payload-inventory.sh"),
      root,
    ],
    { encoding: "utf8" },
  );
  assert.equal(
    paths,
    "dough-example/references/nested/guide.md\ndough-example/runtime/helper.mjs\ndough-update/SKILL.md\n",
  );
});

test("the Bash inventory adapter reports invalid entries without partial paths", (t) => {
  const { root, skills } = releaseDirectory(t);
  writeFileSync(join(skills, "dough-update/two\nlines.md"), "Unsafe path");
  const result = spawnSync(
    "/bin/bash",
    [
      "-c",
      'source "$1"; read_release_payload "$2"',
      "payload-inventory",
      join(root, "Distribution/src/install/open-dough-payload-inventory.sh"),
      root,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    "Unsafe shipped entry (path name): $'dough-update/two\\nlines.md'\n",
  );
});
