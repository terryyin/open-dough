// @ts-check
import { dirname } from "node:path";
import { decideFromRecords } from "./open-dough-update-decision.mjs";

const [phase, source, latest, previous, ...destinations] =
  process.argv.slice(2);
if (phase !== "records") throw new Error("Unknown update decision phase.");
/** @type {import("./open-dough-installation.mjs").NativeRoot[]} */
const roots = [];
for (let index = 0; index < destinations.length; index += 2) {
  const [platform, destination] = destinations.slice(index, index + 2);
  roots.push({ platform, root: dirname(destination), destination });
}
const decision = decideFromRecords({ roots, source, latest, previous });
if (decision.outcome === "refused") {
  console.error(decision.message);
  process.exitCode = decision.status;
} else {
  // The last field preserves tabs inside the destination path.
  for (const { native, installed } of decision.roots)
    console.log(`${native.platform}\t${installed}\t${native.destination}`);
}
