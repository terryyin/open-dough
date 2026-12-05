// @ts-check
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { installPayload } from "../../src/install/open-dough-install-payload.mjs";
import { decideFromRecords } from "../../src/install/open-dough-update-decision.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

/** @typedef {import("../../src/install/open-dough-installation.mjs").InstallRequest} InstallRequest */

/** @param {import("node:test").TestContext} t @param {string} version */
function recordedAt(t, version) {
  const path = realpathSync(mkdtempSync(join(tmpdir(), "update-force-")));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return makeMe.anInstallRelease.withRootsRecordedAt(version).in(path).please();
}

/** Decide under force, perform the decision, and observe both roots at the
 * latest release with the client's sidecar and configuration untouched.
 * @param {{request: InstallRequest, target: string, release: string}} fixture
 */
function forceRestoresLatest({ request, target, release }) {
  const clientFiles = [
    join(target, ".planning/open-dough.json"),
    join(request.roots[0].destination, "LOCAL.md"),
  ];
  for (const path of clientFiles) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `Keep ${path}\n`);
  }
  const decision = decideFromRecords({
    roots: request.roots,
    source: release,
    latest: request.version,
    previous: "1.2.2",
    force: true,
  });
  assert.deepEqual(decision, { outcome: "forced" });
  const result = installPayload({ ...request, mode: "forced" });
  assert.equal(result.outcome, "installation");
  for (const { root, destination } of request.roots) {
    for (const file of request.managedFiles)
      assert.deepEqual(
        readFileSync(join(root, file)),
        readFileSync(join(request.skills, file)),
      );
    assert.equal(
      readFileSync(join(destination, "SOURCE"), "utf8"),
      `${release}\n`,
    );
    assert.equal(
      readFileSync(join(destination, "VERSION"), "utf8"),
      `${request.version}\n`,
    );
  }
  for (const path of clientFiles)
    assert.equal(readFileSync(path, "utf8"), `Keep ${path}\n`);
}

test("force replaces an edited Claude installation", (t) => {
  const fixture = recordedAt(t, "1.2.3");
  writeFileSync(
    join(fixture.request.roots[1].root, "dough-guide/SKILL.md"),
    "Local managed edit.\n",
  );
  forceRestoresLatest(fixture);
});

test("force completes an incomplete installation in either root", (t) => {
  const fixture = recordedAt(t, "1.2.3");
  const [codex, claude] = fixture.request.roots;
  unlinkSync(join(claude.destination, "VERSION"));
  unlinkSync(join(codex.root, "dough-guide/references/notes.md"));
  forceRestoresLatest(fixture);
});

test("force reinstalls an equal installation", (t) => {
  forceRestoresLatest(recordedAt(t, "1.2.3"));
});

test("force replaces a newer installation without a downgrade refusal", (t) => {
  forceRestoresLatest(recordedAt(t, "9.0.0"));
});

test("force with a supplied source replaces roots that hold no records", (t) => {
  const fixture = recordedAt(t, "1.2.3");
  for (const { destination } of fixture.request.roots) {
    unlinkSync(join(destination, "SOURCE"));
    unlinkSync(join(destination, "VERSION"));
  }
  forceRestoresLatest(fixture);
});
