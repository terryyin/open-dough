// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { readManagedFilesDeclaration } from "../../src/install/open-dough-payload-declaration.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";
import { releaseFiles } from "../support/revision-release-files.mjs";

/**
 * @param {import("node:test").TestContext} t
 * @param {"inline" | "grouped"} declaration
 */
function historicalRelease(t, declaration) {
  const root = mkdtempSync(join(tmpdir(), "payload-declaration-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const release = makeMe.aRelease
    .with({
      version: "0.1.1",
      taggedAt: "2026-09-01T00:00:00",
      marker: "historical",
      declaration,
      payload: {
        "dough-update/SKILL.md": "Historical updater.\n",
        "dough-guide/references/notes.md": "Notes for the release.\n",
      },
    })
    .please();
  for (const [path, content] of Object.entries(releaseFiles({}, release))) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return {
    root,
    installer: join(root, "install.sh"),
    fragment: join(root, "src/install/open-dough-execution-payload.sh"),
  };
}

/** @param {string} installer */
function unreadable(installer) {
  return {
    outcome: "unreadable",
    message: `Cannot read managed payload declaration: ${installer}`,
  };
}

test("reads the complete inline historical path list", (t) => {
  const { installer } = historicalRelease(t, "inline");
  assert.deepEqual(readManagedFilesDeclaration(installer), {
    outcome: "read",
    paths: ["dough-update/SKILL.md", "dough-guide/references/notes.md"],
  });
});

test("composes the historical inline and appended declarations in order", (t) => {
  const { installer } = historicalRelease(t, "grouped");
  assert.deepEqual(readManagedFilesDeclaration(installer), {
    outcome: "read",
    paths: ["dough-update/SKILL.md", "dough-guide/references/notes.md"],
  });
});

test("reads multiple literal paths grouped on one line", (t) => {
  const { installer } = historicalRelease(t, "inline");
  writeFileSync(
    installer,
    "managed_files=(\n  dough-update/SKILL.md dough-guide/references/notes.md\n)\n",
  );
  assert.deepEqual(readManagedFilesDeclaration(installer), {
    outcome: "read",
    paths: ["dough-update/SKILL.md", "dough-guide/references/notes.md"],
  });
});

test("refuses a missing historical installer", (t) => {
  const { installer } = historicalRelease(t, "inline");
  rmSync(installer);
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
});

test("refuses an unfinished inline declaration", (t) => {
  const { installer } = historicalRelease(t, "inline");
  writeFileSync(installer, "managed_files=(\n  dough-update/SKILL.md\n");
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
});

test("refuses a declaration without the core update skill", (t) => {
  const { installer } = historicalRelease(t, "inline");
  writeFileSync(
    installer,
    "managed_files=(\n  dough-guide/references/notes.md\n)\n",
  );
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
});

test("refuses the whole composed declaration when its fragment is missing", (t) => {
  const { installer, fragment } = historicalRelease(t, "grouped");
  rmSync(fragment);
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
});

test("refuses the whole composed declaration when its fragment is incomplete", (t) => {
  const { installer, fragment } = historicalRelease(t, "grouped");
  writeFileSync(
    fragment,
    "managed_files+=(\n  dough-guide/references/notes.md\n",
  );
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
});

test("refuses a fragment containing commands without executing them", (t) => {
  const { installer, fragment, root } = historicalRelease(t, "grouped");
  const ran = join(root, "fragment-ran");
  appendFileSync(fragment, `touch '${ran}'\n`);
  assert.deepEqual(
    readManagedFilesDeclaration(installer),
    unreadable(installer),
  );
  assert.equal(existsSync(ran), false);
});

test("reads an installer's declaration without executing its commands", (t) => {
  const { installer, root } = historicalRelease(t, "inline");
  const ran = join(root, "installer-ran");
  appendFileSync(installer, `touch '${ran}'\n`);
  assert.deepEqual(readManagedFilesDeclaration(installer), {
    outcome: "read",
    paths: ["dough-update/SKILL.md", "dough-guide/references/notes.md"],
  });
  assert.equal(existsSync(ran), false);
});

test("the Bash declaration adapter runs the reader from an aliased release path", (t) => {
  const { installer, root } = historicalRelease(t, "grouped");
  const alias = join(root, "release-tools");
  symlinkSync(join(root, "Distribution/src/install"), alias, "dir");
  const paths = execFileSync(
    "/bin/bash",
    [
      "-c",
      'source "$1"; read_managed_files_declaration "$2"',
      "payload-declaration",
      join(alias, "open-dough-payload-declaration.sh"),
      installer,
    ],
    { encoding: "utf8" },
  );
  assert.equal(
    paths,
    "dough-update/SKILL.md\ndough-guide/references/notes.md\n",
  );
});
