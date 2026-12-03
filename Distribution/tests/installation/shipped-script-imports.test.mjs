import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { missingShippedImports } from "../../evaluation/src/shipped-script-imports.mjs";

const shippedSkills = fileURLToPath(
  new URL("../../src/skills", import.meta.url),
);

// Module bytes are the input under test, rather than arranged product state.
// Paths are relative to a workspace holding `skills/` and its siblings.
function misses(t, files) {
  const workspace = mkdtempSync(join(tmpdir(), "shipped-script-imports-"));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(workspace, name)), { recursive: true });
    writeFileSync(join(workspace, name), source);
  }
  return missingShippedImports(join(workspace, "skills"));
}

test("today's shipped skills import only shipped modules", () => {
  assert.deepEqual(missingShippedImports(shippedSkills), []);
});

test("names a script importing a module outside the skills root", (t) => {
  const specifier = "../../../install/open-dough-register-hook-events.mjs";
  assert.deepEqual(
    misses(t, {
      "skills/dough-land/scripts/probe-import.mjs": `import { isPlainObject } from "${specifier}";`,
      "install/open-dough-register-hook-events.mjs":
        "export const isPlainObject = 1;",
    }),
    [{ script: join("dough-land", "scripts", "probe-import.mjs"), specifier }],
  );
});

test("names every absent target across scripts in one run", (t) => {
  assert.deepEqual(
    misses(t, {
      "skills/a/first.mjs":
        'import "./renamed-away.mjs";\nimport "./second.mjs";',
      "skills/a/second.mjs": 'export * from "./gone.mjs";',
    }),
    [
      { script: join("a", "first.mjs"), specifier: "./renamed-away.mjs" },
      { script: join("a", "second.mjs"), specifier: "./gone.mjs" },
    ],
  );
});

test("passes an import written only in template text or a comment", (t) => {
  assert.deepEqual(
    misses(t, {
      "skills/a/generator.mjs":
        'const generated = `import "../../outside.mjs";`;\n// import "./absent.mjs";',
      "outside.mjs": "",
    }),
    [],
  );
});

for (const [form, source] of [
  ["dynamic import", 'await import("../outside.mjs");'],
  ["re-export", 'export { value } from "../outside.mjs";'],
  ["spawned script", 'new URL("../outside.mjs", import.meta.url);'],
]) {
  test(`follows a ${form} reaching outside the skills root`, (t) => {
    assert.deepEqual(
      misses(t, { "skills/script.mjs": source, "outside.mjs": "" }),
      [{ script: "script.mjs", specifier: "../outside.mjs" }],
    );
  });
}
