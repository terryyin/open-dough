// @ts-check
import { readFileSync } from "node:fs";
import { planInstallation } from "./open-dough-installation.mjs";

import { installPayload } from "./open-dough-install-payload.mjs";

const [phase, mode, skills, version, recordedSource, ...destinations] =
  process.argv.slice(2);
if (mode !== "ordinary" && mode !== "forced" && mode !== "replace-verified") {
  throw new Error("Unknown installation mode.");
}
const roots = [];
for (let index = 0; index < destinations.length; index += 3) {
  const [platform, root, destination] = destinations.slice(index, index + 3);
  roots.push({ platform, root, destination });
}
const managedFiles = readFileSync(0, "utf8").split("\n").filter(Boolean);
/** @type {import("./open-dough-installation.mjs").InstallRequest} */
const request = { mode, skills, version, recordedSource, roots, managedFiles };
const result =
  phase === "preflight"
    ? planInstallation(request)
    : installPayload(request, process.env.OPEN_DOUGH_TRACE);
if (phase !== "after-preflight")
  for (const diagnostic of result.diagnostics ?? [])
    process.stderr.write(diagnostic);
if (result.outcome === "refused") {
  console.error(result.message);
  process.exitCode = result.status;
} else if (result.outcome === "planned") {
  console.log(
    result.actions.some((action) => action !== "skip") ? "write" : "skip",
  );
} else {
  for (const root of result.roots) {
    for (const diagnostic of root.diagnostics) process.stderr.write(diagnostic);
    if (root.outcome === "failed") {
      console.error(root.message);
      process.exitCode = root.status;
    } else if (root.action === "skip") {
      console.log(`${root.native.platform}: already current; left unwritten.`);
    } else {
      console.log(
        `${root.native.platform}: installed Open Dough guidance in ${root.native.root} (version ${version}).`,
      );
    }
  }
}
