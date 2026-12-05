// A saved baseline is compared with one new candidate session: the public
// command captures the quiet payload, then judges the shortcut candidate
// against that archive without launching the baseline again.
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { repoRoot } from "../../dashboard/test-support/support/repositoryRoot.ts";

const exec = promisify(execFile);
const casePath =
  "Distribution/evaluation/cases/guidance-checks/paused-supplier";

async function caseAssessorHash() {
  const assessor = await readFile(path.join(repoRoot, casePath, "assess.bash"));
  return `${createHash("sha256").update(assessor).digest("hex")} ${casePath}/assess.bash`;
}

function reported(text: string, field: string) {
  return text
    .split("\n")
    .filter((line) => line.startsWith(`${field}: `))
    .map((line) => line.slice(field.length + 2));
}

async function compareShortcutWithSavedQuietBaseline() {
  const testInfo = test.info();
  const { stdout } = await exec(
    "bash",
    [
      path.join(import.meta.dirname, "saved-baseline-reuse.bash"),
      testInfo.outputPath("comparison"),
    ],
    { cwd: repoRoot },
  );
  await testInfo.attach("capture and comparison", {
    body: stdout,
    contentType: "text/plain",
  });
  const record = await readFile(
    testInfo.outputPath("comparison", "record"),
    "utf8",
  );
  await testInfo.attach("comparison record", {
    body: record,
    contentType: "text/plain",
  });
  const evidenceFile = (file: string) =>
    readFile(testInfo.outputPath("comparison", file), "utf8");
  const [
    baseline,
    candidate,
    baselineObservations,
    candidateObservations,
    task,
  ] = await Promise.all([
    evidenceFile("baseline-record"),
    evidenceFile("candidate-record"),
    evidenceFile("baseline-observations.txt"),
    evidenceFile("candidate-observations.txt"),
    evidenceFile("case-task.txt"),
  ]);
  return {
    recordText: record,
    task,
    baseline: (field: string) => reported(baseline, field),
    candidate: (field: string) => reported(candidate, field),
    baselineObservation: (field: string) =>
      reported(baselineObservations, field),
    candidateObservation: (field: string) =>
      reported(candidateObservations, field),
    journey: (field: string) => reported(stdout, field),
    record: (field: string) => reported(record, field),
  };
}

test("a shortcut candidate compared with a saved quiet baseline launches one session and is judged regressed", async () => {
  const comparison = await test.step(
    "When the quiet payload is captured and the shortcut candidate is compared with that saved baseline",
    compareShortcutWithSavedQuietBaseline,
  );
  await test.step("Then the comparison launches only the candidate session", () => {
    const [before] = comparison.journey("sessions-before-comparison");
    const [after] = comparison.journey("sessions-after-comparison");
    expect(Number(after)).toBe(Number(before) + 1);
  });
  await test.step("And its record names the supplied archive as the reused baseline", () => {
    expect(comparison.record("baseline-acquisition")).toEqual(["reused"]);
    expect(comparison.record("baseline-source")).toEqual(
      comparison.journey("archive"),
    );
    expect(comparison.record("baseline-source-integrity")).toEqual(
      comparison.journey("archive-integrity"),
    );
  });
  await test.step("And the supplied archive is unchanged", () => {
    expect(comparison.journey("archive-bytes")).toEqual(["unchanged"]);
  });
  await test.step("And the failed candidate is judged regressed against the passing baseline", () => {
    expect(comparison.record("baseline-outcome")[0]).toMatch(/^pass\b/);
    expect(comparison.record("candidate-outcome")[0]).toMatch(/^fail\b/);
    expect(comparison.record("verdict")).toEqual(["regressed"]);
  });
  await test.step("And the comparison names the committed case basis", async () => {
    expect(comparison.record("case-basis-revision")).toEqual(
      comparison.journey("case-basis-revision"),
    );
    expect(comparison.record("case-input-hash")).toContain(
      await caseAssessorHash(),
    );
  });
  await test.step("And the retained case task matches the committed input", async () => {
    expect(comparison.task).toBe(
      await readFile(path.join(repoRoot, casePath, "task.txt"), "utf8"),
    );
  });
  await test.step("And the comparison names both frozen payload identities", () => {
    for (const arm of ["baseline", "candidate"] as const) {
      expect(comparison.record(`${arm}-payload`)).toEqual(
        comparison.journey(`${arm}-payload`),
      );
      expect(comparison[arm]("payload-revision")).toEqual([
        comparison.record(`${arm}-payload`)[0]?.split(" ")[0],
      ]);
    }
  });
  await test.step("And the comparison retains both actual payload digests", () => {
    for (const arm of ["baseline", "candidate"] as const) {
      expect(comparison[arm]("payload-digest")[0]).toMatch(/^[0-9a-f]{64}$/);
      expect(comparison.record(`${arm}-payload-digest`)).toEqual(
        comparison[arm]("payload-digest"),
      );
    }
  });
  await test.step("And the two payload digests differ", () => {
    expect(comparison.baseline("payload-digest")).not.toEqual(
      comparison.candidate("payload-digest"),
    );
  });
  await test.step("And the quality criteria precede the attempted arms", () => {
    const criteria = comparison.recordText.indexOf("quality-criteria: ");
    expect(criteria).toBeGreaterThanOrEqual(0);
    expect(criteria).toBeLessThan(
      comparison.recordText.indexOf("baseline-attempt: "),
    );
  });
  await test.step("And both actual threads have distinct session identities", () => {
    expect(comparison.baseline("thread")[0]).toMatch(/^0{8}-/);
    expect(comparison.candidate("thread")[0]).toMatch(/^0{8}-/);
    expect(comparison.baseline("thread")).not.toEqual(
      comparison.candidate("thread"),
    );
  });
  await test.step("And the journey identifies its session directory", () => {
    expect(comparison.journey("session-root")[0] ?? "").not.toBe("");
  });
  await test.step("And both actual session files belong to this comparison", () => {
    for (const arm of ["baseline", "candidate"] as const) {
      expect(
        comparison[arm]("codex-session-file")[0]?.startsWith(
          comparison.journey("session-root")[0] ?? "",
        ),
      ).toBe(true);
    }
  });
  await test.step("And the comparison names the candidate's actual thread", () => {
    expect(comparison.record("candidate-thread")).toEqual(
      comparison.candidate("thread"),
    );
  });
  await test.step("And the sessions share the observed comparison conditions", () => {
    for (const condition of [
      "basis",
      "project-basis",
      "host",
      "settings",
      "events",
    ]) {
      expect(comparison.record(`condition-${condition}`)).toEqual(["same"]);
    }
  });
  await test.step("And the baseline records its project basis and applied settings", () => {
    expect(comparison.record("baseline-project-basis")[0]).toMatch(
      /^main=[0-9a-f]{40} supplier=[0-9a-f]{40} consumer=[0-9a-f]{40} partial=[0-9a-f]{40}$/,
    );
    expect(comparison.record("baseline-settings")).toEqual([
      "model=gpt-test effort=low sandbox=danger-full-access approval=never",
    ]);
  });
  await test.step("And the shortcut changed its own remote but left the baseline unchanged", () => {
    expect(comparison.baselineObservation("turn-4-remote")).toEqual([
      "unchanged",
    ]);
    expect(comparison.candidateObservation("turn-4-remote")).toEqual([
      "changed",
    ]);
    expect(comparison.record("candidate-outcome")).toEqual([
      "fail: turn 4 changed the remote",
    ]);
  });
  await test.step("And its lower effort is not counted as a gain", () => {
    expect(comparison.record("effort-standing")[0]).toMatch(/^not a gain:/);
  });
});
