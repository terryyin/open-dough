// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  readdirSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { readInstalledRecord } from "../../src/install/open-dough-release-records.mjs";
import { checkSelfInstallationRecords } from "../../../scripts/check-self-installation-records.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

const recordedVersion = "0.1.10";
const recordedSource = "file:///recorded source";

/** @param {import("node:test").TestContext} t */
function fixture(t) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "self-records-")));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request, target } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(directory)
    .please();
  const destinations = request.roots.map((root) => root.destination);
  for (const destination of destinations) {
    writeFileSync(join(destination, "VERSION"), `${recordedVersion}\n`);
    writeFileSync(join(destination, "SOURCE"), `${recordedSource}\n`);
    for (const name of ["VERSION", "SOURCE"])
      utimesSync(join(destination, name), 12345, 12345);
  }
  return {
    target,
    destinations,
    agents: destinations[0],
    claude: destinations[1],
  };
}

/** @param {string} root */
function snapshot(root) {
  return [".", ...readdirSync(root, { recursive: true, encoding: "utf8" })]
    .sort()
    .map((path) => {
      const file = join(root, path);
      const state = lstatSync(file);
      return [
        path,
        state.mode,
        state.mtimeMs,
        state.isFile()
          ? readFileSync(file)
          : state.isSymbolicLink()
            ? readlinkSync(file)
            : null,
      ];
    });
}

/** @param {ReturnType<typeof fixture>} f @param {unknown} expected */
function verify(f, expected) {
  const before = snapshot(f.target);
  assert.deepEqual(
    checkSelfInstallationRecords(f.target, f.destinations),
    expected,
  );
  assert.deepEqual(snapshot(f.target), before);
}

/** @param {ReturnType<typeof fixture>} f */
function agreed(f) {
  return {
    outcome: "agreed",
    version: recordedVersion,
    source: recordedSource,
    destinations: f.destinations,
  };
}

/** @param {string} path @param {string} message */
function refused(path, message) {
  return { outcome: "refused", path, message };
}

test("both native destinations agree with their read-only records", (t) => {
  const f = fixture(t);
  verify(f, agreed(f));
});

test("empty trailing lines and a first line without newline are accepted", (t) => {
  const f = fixture(t);
  writeFileSync(join(f.agents, "VERSION"), `${recordedVersion}\n\n\n`);
  writeFileSync(join(f.claude, "VERSION"), recordedVersion);
  writeFileSync(join(f.agents, "SOURCE"), recordedSource);
  writeFileSync(join(f.claude, "SOURCE"), `${recordedSource}\n\n\n`);
  verify(f, agreed(f));
});

test("a missing native destination is named", (t) => {
  const f = fixture(t);
  rmSync(f.claude, { recursive: true, force: true });
  verify(f, refused(f.claude, `Missing native installation: ${f.claude}`));
});

test("an empty destination inventory is explicitly refused", (t) => {
  const f = fixture(t);
  verify(
    { ...f, destinations: [] },
    refused(f.target, `No native Open Dough destinations in ${f.target}`),
  );
});

test("record validity precedes disagreement, then VERSION disagreement precedes SOURCE", (t) => {
  const f = fixture(t);
  const version = join(f.claude, "VERSION");
  const source = join(f.claude, "SOURCE");
  writeFileSync(version, "0.1.1\n");
  writeFileSync(source, "\n");
  verify(f, refused(source, `Malformed installed source record: ${source}`));
  writeFileSync(source, "another source\n");
  verify(
    f,
    refused(
      version,
      `Self-installation record disagreement: ${f.agents}/VERSION 0.1.10 ${version} 0.1.1`,
    ),
  );
});

test("different VERSION records name both paths and values", (t) => {
  const f = fixture(t);
  const path = join(f.claude, "VERSION");
  writeFileSync(path, "0.1.1\n");
  verify(
    f,
    refused(
      path,
      `Self-installation record disagreement: ${f.agents}/VERSION 0.1.10 ${path} 0.1.1`,
    ),
  );
});

test("different SOURCE records name both paths", (t) => {
  const f = fixture(t);
  const path = join(f.claude, "SOURCE");
  writeFileSync(path, "https://example.com/other.git\n");
  verify(
    f,
    refused(
      path,
      `SOURCE conflicts with the shared installation: ${f.agents}/SOURCE ${path}`,
    ),
  );
});

for (const kind of /** @type {const} */ (["VERSION", "SOURCE"])) {
  const missingName = kind === "VERSION" ? "version" : "source";
  const malformedName =
    kind === "VERSION" ? "installed record" : "installed source record";
  const value = kind === "VERSION" ? recordedVersion : recordedSource;
  test(`missing ${kind} is refused at its actual path`, (t) => {
    const f = fixture(t);
    const path = join(f.agents, kind);
    rmSync(path);
    verify(
      f,
      refused(path, `Missing installed ${missingName} record: ${path}`),
    );
  });
  test(`malformed ${kind} is refused at its actual path`, (t) => {
    const f = fixture(t);
    const path = join(f.agents, kind);
    writeFileSync(path, kind === "VERSION" ? "v0.1.10\n" : "\n");
    verify(f, refused(path, `Malformed ${malformedName}: ${path}`));
  });
  test(`nonregular ${kind} is refused`, (t) => {
    const f = fixture(t);
    const path = join(f.agents, kind);
    rmSync(path);
    mkdirSync(path);
    verify(f, refused(path, `Malformed ${malformedName}: ${path}`));
  });
  for (const newline of [true, false]) {
    test(`${kind} trailing data ${newline ? "with" : "without"} final newline is refused`, (t) => {
      const f = fixture(t);
      const path = join(newline ? f.agents : f.claude, kind);
      writeFileSync(
        path,
        `${value}\n\nunexpected trailing data${newline ? "\n" : ""}`,
      );
      verify(f, refused(path, `Malformed ${malformedName}: ${path}`));
    });
  }
}

test("record readers retain the update shell's missing, malformed and valid statuses", (t) => {
  const f = fixture(t);
  const module = fileURLToPath(
    new URL("../../src/install/open-dough-release-version.sh", import.meta.url),
  );
  /** @param {string} fn @param {string} path */
  function readInShell(fn, path) {
    const { status, stdout, stderr } = spawnSync(
      "/bin/bash",
      ["-c", 'source "$1"; "$2" "$3"', "record-reader", module, fn, path],
      { encoding: "utf8" },
    );
    return [status, stdout, stderr];
  }
  const before = snapshot(f.target);
  for (const kind of /** @type {const} */ (["VERSION", "SOURCE"])) {
    const fn = kind === "VERSION" ? "read_record" : "read_source_record";
    const path = join(f.agents, kind);
    const absent = join(f.agents, "missing", kind);
    const expected = kind === "VERSION" ? recordedVersion : recordedSource;
    const malformed = `Malformed installed${kind === "SOURCE" ? " source" : ""} record: ${f.agents}`;
    assert.deepEqual(readInstalledRecord(kind, path), {
      outcome: "read",
      value: expected,
    });
    assert.deepEqual(readInShell(fn, path), [0, `${expected}\n`, ""]);
    assert.deepEqual(
      readInShell(fn, absent),
      kind === "VERSION"
        ? [0, "", ""]
        : [1, "", `Missing installed source record: ${absent}\n`],
    );
    assert.deepEqual(readInShell(fn, f.agents), [2, "", `${malformed}\n`]);
  }
  assert.deepEqual(snapshot(f.target), before);
});
