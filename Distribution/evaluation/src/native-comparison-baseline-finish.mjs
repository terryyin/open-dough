// @ts-check
// Completes the pair's observations after its sessions ran: names where the
// baseline came from, saves a fresh one, and marks conditions the candidate
// that actually ran no longer meets. The pair judge reads what this leaves.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  appliedSettings,
  expectedSettings,
} from "./native-comparison-settings.mjs";
import { exportBaseline } from "./native-comparison-archive.mjs";
import { parseFields } from "./native-comparison-archive-evidence.mjs";
import { retainedUsage } from "./native-comparison-archive-usage.mjs";

/**
 * Reads the decision prepare recorded under `work` and each arm's verdict and
 * observations; rewrites `pair-observations.txt` and writes
 * `baseline-acquisition.txt` under `destination`.
 * @param {import("./native-comparison-baseline-prepare.mjs").BaselineAcquisitionRequest} request
 * @returns {void}
 */
export function finishBaselineAcquisition(request) {
  const { work, destination, source, file, model, effort, requireUsage } =
    request;
  const decision = JSON.parse(
    readFileSync(join(work, "baseline-acquisition.json"), "utf8"),
  );
  const lines = [
    `baseline-acquisition: ${decision.reused ? "reused" : "fresh"}`,
    `baseline-acquisition-reason: ${decision.reason}`,
  ];
  let archive = decision.archive;
  if (!decision.reused) {
    try {
      const attempt = readFileSync(join(work, "baseline/verdict"), "utf8")
        .trimEnd()
        .split("\n")[2];
      if (!attempt) throw new Error("baseline has no retained attempt");
      archive = exportBaseline(
        attempt,
        join(destination, "baseline.json"),
        source,
        join(work, "baseline-current-observations.txt"),
      );
      lines.push(`baseline-saved: ${join(destination, "baseline.json")}`);
    } catch (error) {
      lines.push(
        `baseline-save-unavailable: ${/** @type {Error} */ (error).message}`,
      );
    }
  }
  if (archive) {
    lines.push(
      `baseline-source: ${decision.reused ? file : join(destination, "baseline.json")}`,
      `baseline-observed-at: ${archive.capture.observedAt}`,
      `baseline-source-integrity: ${archive.integrity}`,
      `baseline-original-assessment: ${archive.capture.originalAssessment}`,
      `baseline-source-conditions: ${JSON.stringify(archive.conditions)}`,
    );
  }
  lines.push(
    `observed-arms: ${decision.reused ? "historical baseline; candidate session only" : "fresh baseline and candidate"}`,
  );
  if (decision.reused)
    lines.push(
      "measurement-limit: reused baseline is one dated historical stochastic observation, not a fresh concurrent pair; load, scheduling and latency can differ",
      `baseline-current-assessment: ${decision.assessment.status}; ${decision.assessment.reason}; derived assessment retained separately`,
    );
  const path = join(destination, "pair-observations.txt");
  const fields = parseFields(readFileSync(path, "utf8"));
  const candidateVerdict = readFileSync(join(work, "candidate/verdict"), "utf8")
    .trimEnd()
    .split("\n");
  const candidateAttempt = /** @type {string} */ (candidateVerdict[2]);
  /** @type {{ status: string, totals: unknown }} */
  let usage = { status: "unknown", totals: null };
  try {
    const recordText = readFileSync(join(candidateAttempt, "record"), "utf8"),
      record = parseFields(recordText);
    usage = retainedUsage(
      candidateAttempt,
      record.get("thread"),
      recordText.split("\n").filter((line) => line.startsWith("codex-worker: "))
        .length,
    );
    const actual = appliedSettings(recordText);
    if (
      actual.length &&
      (actual.length !== 1 || actual[0] !== expectedSettings(model, effort))
    )
      fields.set("settings", "differs from requested applied settings");
    if (
      decision.reused &&
      record.get("host-route") !== archive.conditions.route
    )
      fields.set("host", "differs from saved host route");
  } catch {
    /* The existing incomplete/unknown observer fields retain their verdict. */
  }
  for (const arm of ["baseline", "candidate"]) {
    try {
      const observations = parseFields(
        readFileSync(join(work, arm, "observations.txt"), "utf8"),
      );
      if (
        [...observations].some(
          ([key, value]) =>
            /^turn-\d+-(commands|seconds)$/.test(key) &&
            !/^\d+(\.\d+)?$/.test(value),
        )
      )
        fields.set("criteria", `unavailable ${arm} effort measurement`);
    } catch {
      /* Completion remains the existing observer's responsibility. */
    }
  }
  const completeUsage =
    archive?.usage.status === "complete" && usage.status === "complete";
  if (requireUsage && !completeUsage)
    fields.set("criteria", "unavailable required native usage evidence");
  else if (!fields.has("criteria")) fields.set("criteria", "sufficient");
  for (const [arm, observed] of /** @type {const} */ ([
    ["baseline", archive?.usage],
    ["candidate", usage],
  ])) {
    fields.set(
      `${arm}-native-usage`,
      observed?.status === "complete"
        ? JSON.stringify(observed.totals)
        : "unknown",
    );
  }
  writeFileSync(
    path,
    [...fields].map(([key, value]) => `${key}: ${value}\n`).join(""),
  );
  writeFileSync(
    join(destination, "baseline-acquisition.txt"),
    `${lines.join("\n")}\n`,
  );
}
