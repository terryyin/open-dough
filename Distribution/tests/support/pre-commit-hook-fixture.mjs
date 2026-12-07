import { join } from "node:path";
import { committedLintFixture, gitOk, write } from "./lint-runner-fixture.mjs";
import { makeMe } from "./makeMe.mjs";

// The fixture's typechecked program: a JavaScript module whose inferred
// signature a TypeScript consumer depends on, as the dashboard's journeys
// depend on shared fixtures.
export const fixtureModule = "src/fixture.mjs";
const land = (parameters) =>
  `export function land(${parameters}) {\n  return [worktree, identity];\n}\n`;
export const defaulted = land('{ worktree, identity = "story" }');
export const required = land("{ worktree, identity }");
const consumer =
  'import { land } from "./fixture.mjs";\n\nexport const landed = land({ worktree: "w" });\n';

const program = (include) =>
  `{"compilerOptions":{"strict":true,"module":"esnext","target":"esnext","types":[],"lib":["es5"],"moduleResolution":"bundler","allowJs":true,"checkJs":false,"noEmit":true},"include":["${include}"]}\n`;

// A committed repository with this repository's lint runner, configs, and
// tracked hook, and its own small programs behind `typecheck:dashboard` and
// `typecheck:distribution`, plus any further committed files; the fixture sets
// core.hooksPath directly. Without linked dependencies it has no node_modules,
// like a fresh worktree.
export async function hookFixture(
  t,
  { dependencies = true, install = false, files = {} } = {},
) {
  const fixture = await committedLintFixture(
    t,
    makeMe.aRepository
      .withRevision("fixture", {
        backlog: null,
        files: {
          "package.json":
            '{"private":true,"type":"module","scripts":{"lint":"node scripts/lint.mjs","typecheck:dashboard":"tsc -p tsconfig.json","typecheck:distribution":"tsc -p evaluation/tsconfig.json","prepare":"node scripts/install-hooks.mjs"}}\n',
          "tsconfig.json": program("src"),
          "evaluation/tsconfig.json": program("."),
          "evaluation/ok.mjs": "export const ok = 1;\n",
          "src/ok.mjs": "export const ok = 1;\n",
          [fixtureModule]: defaulted,
          "src/consumer.ts": consumer,
          ...files,
        },
      })
      .please(),
    {
      dependencies,
      repositoryFiles: [".githooks/pre-commit", "scripts/install-hooks.mjs"],
    },
  );
  if (!install) {
    gitOk(fixture, "config", "core.hooksPath", ".githooks");
  }
  return fixture;
}

export function head(cwd) {
  return gitOk(cwd, "rev-parse", "HEAD").trim();
}

export function stage(cwd, file, content) {
  write(join(cwd, file), content);
  gitOk(cwd, "add", file);
}
