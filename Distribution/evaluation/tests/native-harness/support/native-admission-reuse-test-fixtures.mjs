import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeMe } from "../../../../tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../../tests/support/repository-fixture.mjs";
import { copiedLayer } from "../../../../tests/support/repository-revision-files.mjs";
import { candidateIdentity } from "../../../src/native-admission-reuse.mjs";
import { parseRecord } from "../../../src/native-admission-reuse-identity.mjs";

const root = fileURLToPath(new URL("../../../../..", import.meta.url));
const cli = join(
  root,
  "Distribution/evaluation/src/native-admission-reuse.mjs",
);
const context = {
  host: "codex",
  version: "controlled-v1",
  model: "controlled-model",
  runtimeSettings: "controlled permissions and settings",
  promptHash: "a".repeat(64),
};
// Discover inputs from the real identity command on the full source tree.
// The comparison cases concern retained evidence, not identity discovery
// itself (native-evidence-identity.sh proves that coverage). Do not carry
// thousands of unrelated source files into every private checkout.
const sourceIdentities = new Map(
  ["codex", "claude"].map((host) => [host, candidateIdentity(root, host)]),
);
// The evaluation harness itself includes runtime machinery (e.g. the
// import-closure tracer) used to produce a manifest but not necessarily an
// input named by that manifest. Keep its sources as real files as well.
const harnessSources = spawnSync(
  "git",
  [
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "-z",
    "--",
    "Distribution/evaluation/src",
    "Distribution/evaluation/cases",
    "Distribution/tests/helpers",
    "package.json",
  ],
  { cwd: root, encoding: "utf8" },
);
assert.equal(harnessSources.status, 0, harnessSources.stderr);
const sourcePaths = new Set(
  harnessSources.stdout
    .split("\0")
    .filter((path) => path && existsSync(join(root, path))),
);
for (const identity of sourceIdentities.values()) {
  const gaps = [];
  const { inputs } = parseRecord(identity, "source", gaps);
  assert.deepEqual(gaps, []);
  for (const { path } of inputs) sourcePaths.add(path);
}
const sourceLayer = copiedLayer(root, [...sourcePaths]);

// The template is keyed on the entire layer and its commit. Confirm the
// narrower checkout produces exactly the full source manifest once per host
// and revision, then reuse that immutable captured evidence, never a current
// candidate identity. Every comparison still hashes its own mutable checkout.
const captures = new Map();
function capturedIdentity(repository, host) {
  const key = `${host}:${repository.trunkSha}`;
  if (!captures.has(key)) {
    const identity = candidateIdentity(repository.integration, host);
    assert.equal(identity, sourceIdentities.get(host));
    captures.set(key, identity);
  }
  return captures.get(key);
}

export async function setup(t, host = "codex") {
  const work = mkdtempSync(join(tmpdir(), "admission-comparison-test."));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  // Required source bytes are an immutable harness layer. The shared
  // repository harness builds it once; every case owns a mutable copy.
  const repository = await materializeLocalCheckout(
    t,
    makeMe.aRepository.withRevision("captured", { backlog: null }).please(),
    { parent: work, layer: sourceLayer, gitTemplates: false },
  );
  const candidate = repository.integration;
  const identity = capturedIdentity(repository, host);
  const currentContext = { ...context, host };
  const attemptId =
    host === "claude" ? "20261108T072449-17c1" : "20261108T072654-1f30";
  const corpus = join(
    root,
    `Distribution/evaluation/tests/fixtures/native-streams/${host}/publication/admission-investigation/${attemptId}`,
  );
  const attempt = join(work, "retained");
  mkdirSync(attempt);
  for (const file of ["events.jsonl.gz", "observations.txt", "response.md"])
    cpSync(join(corpus, file), join(attempt, file));
  writeFileSync(join(attempt, "stderr.log"), "");
  writeFileSync(
    join(attempt, "record"),
    makeMe.aNativeEvidenceRecord
      .with({
        host,
        caseId: "publication/admission-investigation",
        sourceRevision: repository.trunkSha,
        identity,
        promptHash: context.promptHash,
        version: context.version,
        model: context.model,
        runtimeSettings: context.runtimeSettings,
      })
      .please(),
  );
  const contextPath = join(work, "context.json");
  writeFileSync(contextPath, JSON.stringify(currentContext));
  return { work, candidate, attempt, identity, contextPath };
}

// The remaining comparison cost proves current source hashes and replay
// assessment (including missing candidate inputs) against a real checkout.
// Caching the candidate identity would erase that proof; an in-process
// comparison alone previously showed no worthwhile saving.
export function compare(fixture) {
  const run = spawnSync(
    process.execPath,
    [
      cli,
      "--attempt",
      fixture.attempt,
      "--candidate",
      fixture.candidate,
      "--context",
      fixture.contextPath,
    ],
    { encoding: "utf8" },
  );
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}

export const change = (candidate, path, content) =>
  writeFileSync(join(candidate, path), content);
