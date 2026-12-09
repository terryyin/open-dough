import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readdirSync, realpathSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  exec,
  git,
} from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "./makeMe.mjs";
import { layout } from "./repository-history.mjs";

const fixtureModule = new URL("./repository-fixture.mjs", import.meta.url).href;
const storeModule = new URL("./repository-template-store.mjs", import.meta.url)
  .href;

/** Node's arguments to run the module `script` with `args`. */
const running = (script, ...args) => [
  "--input-type=module",
  "-e",
  script,
  ...args,
];

/**
 * A run's store, removed after `t`, and the environment of each named
 * process of that run, with a temporary directory of its own.
 */
function aRunWithAStore(t) {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), "template-store-")));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const store = join(scratch, "store");
  mkdirSync(store);
  return {
    store,
    environment: (name) => {
      const temporary = join(scratch, name);
      mkdirSync(temporary);
      return {
        ...process.env,
        TMPDIR: temporary,
        DOUGH_REPOSITORY_TEMPLATE_STORE: store,
      };
    },
  };
}

test("two processes given one store copy the one built history, each into a repository of its own", async (t) => {
  const { store, environment } = aRunWithAStore(t);
  const description = makeMe.aRepository.withRevision("trunk").please();
  const materializing = `
    import { readdirSync } from "node:fs";
    import { tmpdir } from "node:os";
    const { materializeRepository } = await import(${JSON.stringify(fixtureModule)});
    const { origin, integration, trunkSha } = await materializeRepository(
      JSON.parse(process.argv[1]),
    );
    const ownTemplates = readdirSync(tmpdir()).filter((entry) =>
      entry.startsWith("repository-template-"),
    );
    console.log(JSON.stringify({ origin, integration, trunkSha, ownTemplates }));
  `;
  const materializeInAProcess = async (name) => {
    const { stdout } = await exec(
      process.execPath,
      running(materializing, JSON.stringify(description)),
      { env: environment(name) },
    );
    return JSON.parse(stdout);
  };
  const trunk = async (repository) =>
    (await git(repository, "rev-parse", "main")).stdout.trim();

  const [first, second] = await Promise.all([
    materializeInAProcess("first"),
    materializeInAProcess("second"),
  ]);
  await git(first.integration, "commit", "--allow-empty", "-m", "later work");
  await git(first.integration, "push", "origin", "main");

  const [template, ...others] = readdirSync(store);
  assert.deepEqual(others, []);
  assert.deepEqual(first.ownTemplates, []);
  assert.deepEqual(second.ownTemplates, []);
  assert.equal(first.trunkSha, second.trunkSha);
  assert.notEqual(await trunk(first.origin), first.trunkSha);
  assert.equal(await trunk(second.origin), second.trunkSha);
  assert.equal(
    await trunk(layout(join(store, template, "template")).origin),
    first.trunkSha,
  );
});

test("a process builds its own template at once when the builder holding the claim was killed", async (t) => {
  const { store, environment } = aRunWithAStore(t);
  const holdingTheClaim = `
    const { templateOf } = await import(${JSON.stringify(storeModule)});
    templateOf("one key", () => {
      console.log("building");
      return new Promise(() => {});
    });
    setInterval(() => {}, 1000);
  `;
  const askingAfterwards = `
    const { templateOf } = await import(${JSON.stringify(storeModule)});
    const asked = Date.now();
    const { root, facts } = await templateOf("one key", async (root) => ({
      builtAt: root,
    }));
    console.log(JSON.stringify({ root, facts, waitedMs: Date.now() - asked }));
  `;
  const builder = spawn(process.execPath, running(holdingTheClaim), {
    env: environment("builder"),
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => builder.kill("SIGKILL"));
  await once(builder.stdout, "data");
  const ended = once(builder, "exit");
  builder.kill("SIGKILL");
  await ended;

  const { stdout } = await exec(process.execPath, running(askingAfterwards), {
    env: environment("asker"),
  });

  const { root, facts, waitedMs } = JSON.parse(stdout);
  assert.deepEqual(facts, { builtAt: root });
  assert.ok(!root.startsWith(store), `${root} is the store's template`);
  // Far under the 15 seconds a waiter gives a builder that is still there.
  assert.ok(
    waitedMs < 5_000,
    `waited ${waitedMs} ms for a builder that is gone`,
  );
});
