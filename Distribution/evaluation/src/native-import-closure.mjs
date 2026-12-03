#!/usr/bin/env node
// node native-import-closure.mjs ROOT MODULE...
// Prints, one per line and sorted, each MODULE and every module it reaches
// through the relative references `module-references.mjs` reads (imports and
// spawned `new URL(…, import.meta.url)` scripts), as paths relative to ROOT. A
// native evidence identity hashes this closure so a change to any module a
// journey's command runs or spawns changes the identity. Exits non-zero when a
// reached module cannot be read.
import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { moduleReferences } from "./module-references.mjs";

const [root, ...modules] = process.argv.slice(2);
if (!root || modules.length === 0) {
  process.stderr.write("usage: native-import-closure.mjs ROOT MODULE...\n");
  process.exit(2);
}

const seen = new Set();
const pending = modules.map((module) => resolve(root, module));
while (pending.length > 0) {
  const file = pending.pop();
  if (seen.has(file)) continue;
  seen.add(file);
  for (const specifier of moduleReferences(readFileSync(file, "utf8"), file))
    pending.push(join(dirname(file), specifier));
}
const closure = [...seen].map((file) => relative(root, file)).sort();
process.stdout.write(`${closure.join("\n")}\n`);
