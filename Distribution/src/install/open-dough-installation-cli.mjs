// @ts-check
import { readFileSync } from "node:fs";
import { planInstallation } from "./open-dough-installation.mjs";

const [mode, skills, version, recordedSource, ...destinations] =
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
const plan = planInstallation({
  mode,
  skills,
  version,
  recordedSource,
  roots,
  managedFiles,
});
for (const diagnostic of plan.diagnostics ?? [])
  process.stderr.write(diagnostic);
if (plan.outcome === "refused") {
  console.error(plan.message);
  process.exitCode = plan.status;
} else {
  for (const action of plan.actions) console.log(action);
}
