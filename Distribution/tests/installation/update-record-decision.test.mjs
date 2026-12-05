// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  decideFromBaselines,
  decideFromRecords,
} from "../../src/install/open-dough-update-decision.mjs";
import { fixtureFiles } from "../support/fixture-observation.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

/** @param {import("node:test").TestContext} t @param {string} version */
function recordedAt(t, version) {
  const path = realpathSync(mkdtempSync(join(tmpdir(), "update-decision-")));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const { request, release } = makeMe.anInstallRelease
    .withRootsRecordedAt(version)
    .in(path)
    .please();
  const [codex, claude] = request.roots;
  /** @param {string} latest @param {string} previous */
  const decide = (latest, previous) =>
    decideFromRecords({
      roots: request.roots,
      source: release,
      latest,
      previous,
    });
  // Each root's baseline is the small release itself, every path delivered.
  const baseline = {
    skills: request.skills,
    entries: request.managedFiles.map((path) => ({ path, delivered: true })),
  };
  /** @param {string} latest */
  const verify = (latest) =>
    decideFromBaselines({
      roots: request.roots.map((native) => ({
        native,
        recorded: { installed: version, baseline },
      })),
      latest,
    });
  return { codex, claude, decide, verify, path };
}

/** @param {string} message */
function refused(message) {
  return { outcome: "refused", status: 1, message };
}

test("a clean older installation requests one baseline per recorded version", (t) => {
  const { codex, claude, decide } = recordedAt(t, "0.1.9");
  assert.deepEqual(decide("0.1.10", "0.1.9"), {
    outcome: "baselines-needed",
    roots: [
      { native: codex, installed: "0.1.9" },
      { native: claude, installed: "0.1.9" },
    ],
    baselines: ["0.1.9"],
  });
  writeFileSync(join(claude.destination, "VERSION"), "0.1.10\n");
  const mixed = decide("0.1.10", "0.1.9");
  assert.deepEqual("baselines" in mixed && mixed.baselines, [
    "0.1.9",
    "0.1.10",
  ]);
});

test("an absent root is left out of the record decision", (t) => {
  const { codex, claude, decide } = recordedAt(t, "0.1.9");
  rmSync(codex.root, { recursive: true });
  const decision = decide("0.1.10", "0.1.9");
  assert.deepEqual("roots" in decision && decision.roots, [
    { native: claude, installed: "0.1.9" },
  ]);
});

test("an unreadable or foreign SOURCE refuses before any baseline", (t) => {
  const { codex, claude, decide } = recordedAt(t, "0.1.9");
  const conflict = refused(
    "claude: SOURCE conflicts with the shared installation; ordinary update refuses without writes.",
  );
  writeFileSync(join(claude.destination, "SOURCE"), "https://elsewhere\n");
  assert.deepEqual(decide("0.1.10", "0.1.9"), conflict);
  writeFileSync(join(claude.destination, "SOURCE"), "\n");
  assert.deepEqual(decide("0.1.10", "0.1.9"), conflict);
  unlinkSync(join(claude.destination, "SOURCE"));
  assert.deepEqual(decide("0.1.10", "0.1.9"), conflict);
  writeFileSync(join(codex.destination, "SOURCE"), "a\nb\n");
  assert.deepEqual(
    decide("0.1.10", "0.1.9"),
    refused(
      "codex: SOURCE conflicts with the shared installation; ordinary update refuses without writes.",
    ),
  );
});

test("a missing or malformed VERSION refuses before any baseline", (t) => {
  const { claude, decide } = recordedAt(t, "0.1.9");
  const version = join(claude.destination, "VERSION");
  const malformed =
    "claude: missing or malformed VERSION; ordinary all-tool update refuses without writes.";
  unlinkSync(version);
  assert.deepEqual(
    decide("0.1.10", "0.1.9"),
    refused(`Missing installed version record: ${version}\n${malformed}`),
  );
  for (const bytes of ["v0.1.9\n", "0.1.9\n0.1.10\n", ""]) {
    writeFileSync(version, bytes);
    assert.deepEqual(
      decide("0.1.10", "0.1.9"),
      refused(`Malformed installed record: ${version}\n${malformed}`),
    );
  }
});

test("a zero-padded previous release bounds the window like its plain form", (t) => {
  const { decide } = recordedAt(t, "0.1.9");
  assert.deepEqual(decide("0.1.10", "0.1.09"), decide("0.1.10", "0.1.9"));
});

test("an installation outside the previous-to-latest window refuses", (t) => {
  const { codex, decide } = recordedAt(t, "0.1.9");
  assert.deepEqual(
    decide("0.1.8", "0.1.7"),
    refused(
      "codex: installed 0.1.9 is newer than source 0.1.8; ordinary all-tool update refuses without a downgrade.",
    ),
  );
  writeFileSync(join(codex.destination, "VERSION"), "0.1.2\n");
  assert.deepEqual(
    decide("0.1.10", "0.1.9"),
    refused(
      "codex: installed 0.1.2 is older than the supported update baseline (previous 0.1.9, latest 0.1.10). Use --force to explicitly reinstall latest.",
    ),
  );
  assert.deepEqual(
    decide("0.1.10", ""),
    refused(
      "codex: installed 0.1.2 is older than the supported update baseline (previous none, latest 0.1.10). Use --force to explicitly reinstall latest.",
    ),
  );
});

/** @param {string} root @param {string} file */
function mismatch(root, file) {
  return refused(
    `Managed payload mismatch: ${root} ${file}\nInstalled files do not match recorded release 0.1.9; ordinary update requires an unchanged installation.`,
  );
}

test("an edited managed file in the Claude root refuses with both roots unchanged", (t) => {
  const { claude, verify, path } = recordedAt(t, "0.1.9");
  writeFileSync(join(claude.root, "dough-guide/SKILL.md"), "Edited.\n");
  const before = fixtureFiles(path);
  assert.deepEqual(
    verify("0.1.10"),
    mismatch(claude.root, "dough-guide/SKILL.md"),
  );
  assert.deepEqual(fixtureFiles(path), before);
});

test("a missing managed file in the Codex/Cursor root refuses with both roots unchanged", (t) => {
  const { codex, verify, path } = recordedAt(t, "0.1.9");
  unlinkSync(join(codex.root, "dough-guide/references/notes.md"));
  const before = fixtureFiles(path);
  assert.deepEqual(
    verify("0.1.10"),
    mismatch(codex.root, "dough-guide/references/notes.md"),
  );
  assert.deepEqual(fixtureFiles(path), before);
});

test("verified roots are current at the latest release and updatable before it", (t) => {
  const { claude, verify } = recordedAt(t, "0.1.9");
  const managed = join(claude.root, "dough-guide/SKILL.md");
  const mtime = statSync(managed).mtimeMs;
  assert.deepEqual(verify("0.1.9"), { outcome: "current" });
  assert.equal(statSync(managed).mtimeMs, mtime);
  assert.deepEqual(verify("0.1.10"), { outcome: "update" });
});

test(
  "an unreadable VERSION keeps the host reader's diagnostic",
  { skip: process.getuid?.() === 0 },
  (t) => {
    const { claude, decide } = recordedAt(t, "0.1.9");
    const version = join(claude.destination, "VERSION");
    chmodSync(version, 0o000);
    // The host's own reader words and quotes the path (GNU and BSD differ).
    const hostReader = spawnSync("cat", [version], { encoding: "utf8" });
    assert.match(hostReader.stderr, /Permission denied/);
    assert.deepEqual(
      decide("0.1.10", "0.1.9"),
      refused(
        `${hostReader.stderr}Malformed installed record: ${version}\nclaude: missing or malformed VERSION; ordinary all-tool update refuses without writes.`,
      ),
    );
  },
);
