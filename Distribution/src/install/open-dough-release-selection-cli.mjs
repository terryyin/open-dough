// @ts-check
import { readFileSync } from "node:fs";
import {
  compareVersions,
  parseTagListing,
  releaseCommits,
  selectRelease,
} from "./open-dough-release-selection.mjs";

const [mode, source, second] = process.argv.slice(2);
if (mode === "compare") {
  console.log(compareVersions(source, second));
} else if (mode === "list") {
  for (const { version, object } of releaseCommits(
    parseTagListing(readFileSync(0, "utf8")),
  ))
    console.log(`${version}\t${object}`);
} else if (mode === "select") {
  const result = selectRelease(
    parseTagListing(readFileSync(0, "utf8")),
    source,
  );
  if (result.outcome === "refused") {
    console.error(result.message);
    process.exitCode = 1;
  } else {
    console.log(
      [result.tag, result.commit, result.version, result.previous].join("\t"),
    );
  }
} else {
  throw new Error("Unknown release selection operation.");
}
