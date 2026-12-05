// @ts-check
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  decideFromBaselines,
  decideFromRecords,
} from "./open-dough-update-decision.mjs";

/** @typedef {import("./open-dough-installation.mjs").NativeRoot} NativeRoot */
/** @typedef {import("./open-dough-update-decision.mjs").BaselineRoot} BaselineRoot */
/** @typedef {import("./open-dough-update-decision.mjs").BaselineEntry} BaselineEntry */
/** @typedef {import("./open-dough-update-decision.mjs").UpdateRefusal} UpdateRefusal */
/** @typedef {import("./open-dough-update-decision.mjs").RecordDecision} RecordDecision */
/** @typedef {import("./open-dough-update-decision.mjs").BaselineDecision} BaselineDecision */

/** @param {string[]} destinations @returns {NativeRoot[]} */
function nativeRoots(destinations) {
  const roots = [];
  for (let index = 0; index < destinations.length; index += 2) {
    const [platform, destination] = destinations.slice(index, index + 2);
    roots.push({ platform, root: dirname(destination), destination });
  }
  return roots;
}

/** Stdin holds one "root<TAB>installed<TAB>skills<TAB>destination" line per
 * recorded root, followed by its baseline's "delivered|absent<TAB>path" lines.
 * @param {NativeRoot[]} roots @returns {BaselineRoot[]}
 */
function baselineRoots(roots) {
  /** @type {Map<string, {installed: string, baseline: {skills: string, entries: BaselineEntry[]}}>} */
  const recorded = new Map();
  /** @type {BaselineEntry[]} */
  let entries = [];
  for (const line of readFileSync(0, "utf8").split("\n")) {
    if (line === "") continue;
    const [kind, ...fields] = line.split("\t");
    if (kind === "root") {
      const [installed, skills, ...destination] = fields;
      entries = [];
      recorded.set(destination.join("\t"), {
        installed,
        baseline: { skills, entries },
      });
    } else {
      entries.push({
        path: fields.join("\t"),
        delivered: kind === "delivered",
      });
    }
  }
  return roots.map((native) => ({
    native,
    recorded: recorded.get(native.destination) ?? null,
  }));
}

/** Write a refusal's message to stderr and set its exit status.
 * @param {RecordDecision | BaselineDecision} decision
 * @returns {decision is UpdateRefusal}
 */
function reportedRefusal(decision) {
  if (decision.outcome !== "refused") return false;
  process.stderr.write(`${decision.message}\n`);
  process.exitCode = decision.status;
  return true;
}

const [phase, ...args] = process.argv.slice(2);
if (phase === "records") {
  const force = args[0] === "--force";
  const [source, latest, previous, ...destinations] = args.slice(force ? 1 : 0);
  const decision = decideFromRecords({
    roots: nativeRoots(destinations),
    source,
    latest,
    previous,
    force,
  });
  if (decision.outcome === "forced") console.log(decision.outcome);
  else if (!reportedRefusal(decision)) {
    // The last field preserves tabs inside the destination path.
    for (const { native, installed } of decision.roots)
      console.log(`${native.platform}\t${installed}\t${native.destination}`);
  }
} else if (phase === "baselines") {
  const [latest, ...destinations] = args;
  const decision = decideFromBaselines({
    roots: baselineRoots(nativeRoots(destinations)),
    latest,
  });
  if (!reportedRefusal(decision)) console.log(decision.outcome);
} else {
  throw new Error("Unknown update decision phase.");
}
