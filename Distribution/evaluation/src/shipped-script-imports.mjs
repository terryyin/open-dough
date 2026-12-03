// Shipped script imports: every literal relative module reference in a `.mjs`
// file under a skills root, read by `module-references.mjs`, whose target lies
// outside that root or does not exist. An installation copies only the skills
// root, so such a reference loads in the source checkout and fails in a
// client's. Kept apart from the scanner so changing this check leaves native
// evidence identities, which hash the scanner, unchanged.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { moduleReferences } from "./module-references.mjs";

// Each `{ script, specifier }` miss, with `script` relative to `skillsRoot`,
// sorted by script and then in source order.
export function missingShippedImports(skillsRoot) {
  const root = resolve(skillsRoot);
  return readdirSync(root, { recursive: true })
    .filter((path) => path.endsWith(".mjs"))
    .sort()
    .flatMap((script) => {
      const file = join(root, script);
      return moduleReferences(readFileSync(file, "utf8"), file)
        .filter((specifier) => {
          const target = resolve(dirname(file), specifier);
          return !target.startsWith(root + sep) || !existsSync(target);
        })
        .map((specifier) => ({ script, specifier }));
    });
}
