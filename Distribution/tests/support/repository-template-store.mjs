// @ts-check
// Read-only templates, each built once and copied by every consumer
// (repository-fixture.mjs). In the store a run names, the first process to
// need a template claims it, builds it there and records its facts last; every
// other process of the run waits for those facts. scripts/test.sh names the
// store and removes it with the run. Without one, or when the store cannot
// supply it, a process builds its own and removes it on exit.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

/** The environment variable a run names its store directory in. */
const templateStoreVariable = "DOUGH_REPOSITORY_TEMPLATE_STORE";

const builderFile = "builder";
const factsFile = "facts.json";
// A waiter gives up on a live builder after this long and builds its own.
const waitLimitMs = 15_000;
const pollMs = 20;

/** The claims this process is still building. @type {Set<string>} */
const building = new Set();
process.once("exit", () => {
  for (const claim of building) withdraw(claim);
});

/**
 * Take an unfinished claim out of the store, so the next process to need it
 * claims it afresh. The rename keeps a concurrent new claim out of the removal.
 * @param {string} claim
 */
function withdraw(claim) {
  building.delete(claim);
  const withdrawn = `${claim}.withdrawn-${process.pid}`;
  try {
    renameSync(claim, withdrawn);
  } catch {
    return;
  }
  rmSync(withdrawn, { recursive: true, force: true });
}

/**
 * Claim by exclusive creation of the builder's process id.
 * @param {string} claim
 */
function take(claim) {
  try {
    if (!existsSync(claim)) mkdirSync(claim);
    writeFileSync(join(claim, builderFile), `${process.pid}`, { flag: "wx" });
    return true;
  } catch (error) {
    const { code } = /** @type {NodeJS.ErrnoException} */ (error);
    if (code === "EEXIST" || code === "ENOENT") return false;
    throw error;
  }
}

/**
 * Whether the claim's builder is still there to finish it: `withdrawn` when
 * the claim left the store, `vanished` when its process ended without facts.
 * @param {string} claim
 * @returns {"building" | "withdrawn" | "vanished"}
 */
function builder(claim) {
  let pid;
  try {
    pid = Number(readFileSync(join(claim, builderFile), "utf8"));
  } catch {
    return "withdrawn";
  }
  // The id is written just after the exclusive creation.
  if (!pid) return "building";
  try {
    process.kill(pid, 0);
    return "building";
  } catch (error) {
    const { code } = /** @type {NodeJS.ErrnoException} */ (error);
    return code === "EPERM" ? "building" : "vanished";
  }
}

/**
 * The store's one template for `key`, built by `build` at the root it is
 * given when this process is the first to need it. `undefined` when the
 * store is gone, the builder vanished or the wait reached its limit: the
 * caller then builds a template of its own.
 * @template Facts
 * @param {string} store
 * @param {string} key everything that determines the built bytes
 * @param {(root: string) => Promise<Facts>} build
 * @returns {Promise<{ root: string, facts: Facts } | undefined>}
 */
async function sharedTemplate(store, key, build) {
  if (!existsSync(store)) return undefined;
  const name = createHash("sha256").update(key).digest("hex").slice(0, 32);
  const directory = realpathSync(store);
  const claim = join(directory, name);
  const root = join(claim, "template");
  const recorded = join(claim, factsFile);
  const deadline = Date.now() + waitLimitMs;
  for (;;) {
    if (existsSync(recorded))
      return { root, facts: JSON.parse(readFileSync(recorded, "utf8")) };
    if (!existsSync(directory)) return undefined;
    if (take(claim)) {
      building.add(claim);
      try {
        mkdirSync(root);
        const facts = await build(root);
        writeFileSync(`${recorded}.writing`, JSON.stringify(facts));
        renameSync(`${recorded}.writing`, recorded);
        building.delete(claim);
        return { root, facts };
      } catch (error) {
        withdraw(claim);
        throw error;
      }
    }
    const state = builder(claim);
    if (state === "vanished" && !existsSync(recorded)) return undefined;
    if (state === "building") {
      if (Date.now() > deadline) return undefined;
      await sleep(pollMs);
    }
    // No builder holds the claim, or its facts were recorded since the look
    // above: look again at once.
  }
}

/** @type {Map<string, Promise<{ root: string, facts: any }>>} */
const templates = new Map();
/** The templates this process built for itself. @type {Set<string>} */
const ownRoots = new Set();
process.once("exit", () => {
  for (const root of ownRoots) rmSync(root, { recursive: true, force: true });
});

/**
 * @template Facts
 * @param {(root: string) => Promise<Facts>} build
 */
async function ownTemplate(build) {
  const root = realpathSync(
    mkdtempSync(join(tmpdir(), "repository-template-")),
  );
  ownRoots.add(root);
  try {
    return { root, facts: await build(root) };
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    ownRoots.delete(root);
    throw error;
  }
}

/**
 * The template for `key`, asked for once per process: the run's one when a
 * store is named and `ownOnly` is unset, this process's own otherwise.
 * `build` builds it at the empty root it is given and resolves to its
 * JSON-serializable facts.
 * @template Facts
 * @param {string} key everything that determines the built bytes
 * @param {(root: string) => Promise<Facts>} build
 * @param {{ ownOnly?: boolean }} [options]
 * @returns {Promise<{ root: string, facts: Facts }>}
 */
export function templateOf(key, build, { ownOnly = false } = {}) {
  const existing = templates.get(key);
  if (existing) return existing;
  const store = process.env[templateStoreVariable];
  const template = (async () => {
    const shared =
      store && !ownOnly ? await sharedTemplate(store, key, build) : undefined;
    return shared ?? ownTemplate(build);
  })();
  template.catch(() => templates.delete(key));
  templates.set(key, template);
  return template;
}
