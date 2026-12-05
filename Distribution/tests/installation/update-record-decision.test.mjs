// @ts-check
import assert from "node:assert/strict";
import {
  mkdtempSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { decideFromRecords } from "../../src/install/open-dough-update-decision.mjs";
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
  return { codex, claude, decide };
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
