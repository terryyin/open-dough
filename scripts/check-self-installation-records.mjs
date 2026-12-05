// @ts-check
import { statSync } from "node:fs";
import { join } from "node:path";
import { isDirectEntry } from "../Distribution/src/install/open-dough-cli-entry.mjs";
import { readInstalledRecord } from "../Distribution/src/install/open-dough-release-records.mjs";

/** @typedef {{outcome: "agreed", version: string, source: string, destinations: readonly string[]} | {outcome: "refused", path: string, message: string}} RecordAgreement */

/** @param {string} path */
function isInstallation(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Read and agree the records in native-destination order before examining any
 * local tag. The caller supplies the platform owner's destination inventory.
 * @param {string} target
 * @param {readonly string[]} destinations
 * @returns {RecordAgreement}
 */
export function checkSelfInstallationRecords(target, destinations) {
  /** @type {{destination: string, version: string, source: string} | undefined} */
  let recorded;
  for (const destination of destinations) {
    if (!isInstallation(destination))
      return {
        outcome: "refused",
        path: destination,
        message: `Missing native installation: ${destination}`,
      };
    const version = readInstalledRecord(
      "VERSION",
      join(destination, "VERSION"),
    );
    if (version.outcome !== "read") return { ...version, outcome: "refused" };
    const source = readInstalledRecord("SOURCE", join(destination, "SOURCE"));
    if (source.outcome !== "read") return { ...source, outcome: "refused" };
    if (recorded) {
      if (version.value !== recorded.version)
        return {
          outcome: "refused",
          path: join(destination, "VERSION"),
          message: `Self-installation record disagreement: ${recorded.destination}/VERSION ${recorded.version} ${destination}/VERSION ${version.value}`,
        };
      if (source.value !== recorded.source)
        return {
          outcome: "refused",
          path: join(destination, "SOURCE"),
          message: `SOURCE conflicts with the shared installation: ${recorded.destination}/SOURCE ${destination}/SOURCE`,
        };
    } else
      recorded = { destination, version: version.value, source: source.value };
  }
  if (!recorded)
    return {
      outcome: "refused",
      path: target,
      message: `No native Open Dough destinations in ${target}`,
    };
  return {
    outcome: "agreed",
    version: recorded.version,
    source: recorded.source,
    destinations,
  };
}

if (isDirectEntry(import.meta.url)) {
  const [, , target, ...destinations] = process.argv;
  const result = checkSelfInstallationRecords(target, destinations);
  if (result.outcome === "agreed") console.log(result.version);
  else {
    console.error(result.message);
    process.exitCode = 1;
  }
}
