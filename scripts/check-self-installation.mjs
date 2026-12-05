// @ts-check
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isDirectEntry } from "../Distribution/src/install/open-dough-cli-entry.mjs";
import { compareReleasePayload } from "../Distribution/src/install/open-dough-payload-comparison.mjs";
import { emitInventoryIssues } from "../Distribution/src/install/open-dough-payload-inventory.mjs";
import { checkSelfInstallationRecords } from "./check-self-installation-records.mjs";

/** @typedef {{outcome: "matched"} | {outcome: "different", root: string, path: string} |
 * {outcome: "refused", message: string} |
 * {outcome: "unreadable", issues: import("../Distribution/src/install/open-dough-payload-inventory.mjs").InventoryIssue[]}} SelfInstallationCheck */

/** @param {string} target @param {...string} args */
function localGit(target, ...args) {
  return spawnSync("git", ["-C", target, ...args], {
    encoding: "utf8",
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
  });
}

/** Compare both native installations with their agreed local release tag.
 * The tag object, not HEAD or the recorded SOURCE URL, supplies its bytes.
 * @param {string} candidate
 * @param {string} target
 * @param {readonly string[]} destinations
 * @returns {SelfInstallationCheck}
 */
export function checkSelfInstallation(candidate, target, destinations) {
  if (localGit(target, "rev-parse", "--is-inside-work-tree").status !== 0)
    return {
      outcome: "refused",
      message: `Target is not a git work tree: ${target}`,
    };
  const records = checkSelfInstallationRecords(target, destinations);
  if (records.outcome !== "agreed") return records;
  const tag = `v${records.version}`;
  const revision = localGit(
    target,
    "rev-parse",
    "--verify",
    "--quiet",
    `refs/tags/${tag}`,
  );
  if (revision.status !== 0)
    return {
      outcome: "refused",
      message: `No numeric release tag ${tag} in ${target}`,
    };

  const temporary = mkdtempSync(join(tmpdir(), "self-installation-"));
  try {
    const historical = join(temporary, "tagged");
    const archive = join(temporary, "tag.tar");
    mkdirSync(historical);
    const archived = localGit(
      target,
      "archive",
      "--format=tar",
      `--output=${archive}`,
      revision.stdout.trim(),
    );
    const extracted =
      archived.status === 0
        ? spawnSync("tar", ["-xf", archive, "-C", historical], {
            encoding: "utf8",
          })
        : archived;
    if (extracted.status !== 0) {
      const detail = extracted.stderr?.trim() || extracted.error?.message;
      return {
        outcome: "refused",
        message: [
          detail,
          `Failed to materialize local tag ${tag} from ${target}`,
        ]
          .filter(Boolean)
          .join("\n"),
      };
    }
    for (const destination of records.destinations) {
      const root = dirname(destination);
      const result = compareReleasePayload(candidate, historical, root);
      if (result.outcome === "different") return { ...result, root };
      if (result.outcome === "unreadable") return result;
    }
    return { outcome: "matched" };
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (isDirectEntry(import.meta.url)) {
  const [, , candidate, target, ...destinations] = process.argv;
  const result = checkSelfInstallation(candidate, target, destinations);
  switch (result.outcome) {
    case "matched":
      process.stdout.write("matched\0");
      break;
    case "different":
      process.stdout.write(`different\0${result.root}\0${result.path}\0`);
      process.exitCode = 1;
      break;
    case "refused":
      process.stdout.write(`refused\0${result.message}\0`);
      process.exitCode = 1;
      break;
    case "unreadable":
      emitInventoryIssues(result.issues);
      process.exitCode = 1;
  }
}
