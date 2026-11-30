// Replaces one filesystem function inside a dashboard server process so a spec
// can observe, hold, or fail its file operations at a chosen point. The server
// imports the written module through the returned environment.

import { writeFileSync } from "node:fs";

// `replacement` is the source of the replacing async function. In it,
// `original` is the replaced function and `fs` is `node:fs`.
export function fsPromisesHook(
  module: string,
  name: "mkdir" | "rename" | "writeFile" | "rm",
  replacement: string,
): { NODE_OPTIONS: string } {
  writeFileSync(
    module,
    `import fs from 'node:fs'; import promises from 'node:fs/promises'; import {syncBuiltinESMExports} from 'node:module';
const original = promises.${name};
promises.${name} = ${replacement};
syncBuiltinESMExports();`,
  );
  return { NODE_OPTIONS: `--import=${JSON.stringify(module)}` };
}

// A synchronous filesystem probe cannot await a marker. It can observe a call,
// refuse acquisition with EEXIST, letting the production retry yield, or end
// the process inside the call.
export function fsSyncHook(
  module: string,
  name: "mkdirSync" | "writeFileSync" | "rmSync",
  replacement: string,
): { NODE_OPTIONS: string } {
  writeFileSync(
    module,
    `import fs from 'node:fs'; import {syncBuiltinESMExports} from 'node:module';
const original = fs.${name};
fs.${name} = ${replacement};
syncBuiltinESMExports();`,
  );
  return { NODE_OPTIONS: `--import=${JSON.stringify(module)}` };
}
