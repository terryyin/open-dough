// @ts-check
// The `preparation` of one fresh-work request as data: quick ordinary-Git work
// owning `work.txt`, every project operation not required until a case names
// what it runs. Planned work owns its plan unless the case states ownership.

const notRequired = {
  notRequired: "project context establishes no applicable operation",
};

/** @typedef {"generation" | "formatting" | "summary"} Operation */
/** @typedef {{ command?: string[], notRequired?: string, timeoutMs?: number }} OperationRequirement */

export class FreshPreparationBuilder {
  /** @type {Record<string, any>} */
  #preparation = {
    kind: "quick",
    commit: "git",
    generation: notRequired,
    formatting: notRequired,
    summary: notRequired,
  };
  /** @type {{ ownedPaths?: string[], stagedPaths: string[] }} */
  #staging = { stagedPaths: [] };
  /** @type {string | undefined} */
  #log;
  /** @type {Partial<Record<Operation, { source: string, timeoutMs?: number }>>} */
  #sources = {};

  /** Each Node operation appends its name to `log` before its own source. */
  loggingTo(/** @type {string} */ log) {
    this.#log = log;
    return this;
  }

  /**
   * `operation` runs Node `source` in the workspace.
   * @param {Operation} operation
   * @param {{ timeoutMs?: number }} [options]
   */
  running(operation, source = "", options = {}) {
    this.#sources[operation] = { source, ...options };
    return this;
  }

  /** @param {Operation} operation @param {string[]} command */
  runningCommand(operation, command) {
    this.#preparation[operation] = { command };
    return this;
  }

  /** Planned work selecting `slice` of the workspace plan at `path`. */
  plannedIn(path = "PLAN.md", slice = 4) {
    this.#preparation.kind = "planned";
    this.#preparation.plan = { path, slice };
    return this;
  }

  /** Progress publication of the selected slice, which stays unfinished. */
  asProgress() {
    this.#preparation.progress = true;
    return this;
  }

  /** @param {"agent" | "git"} contract */
  committedBy(contract) {
    this.#preparation.commit = contract;
    return this;
  }

  /** @param {string[]} paths */
  owning(...paths) {
    this.#staging.ownedPaths = paths;
    return this;
  }

  /** @param {string[]} paths */
  withStaged(...paths) {
    this.#staging.stagedPaths = paths;
    return this;
  }

  please() {
    const preparation = structuredClone(this.#preparation);
    const log = this.#log;
    for (const [name, { source, ...options }] of Object.entries(
      this.#sources,
    )) {
      const logged = log
        ? `require('node:fs').appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(`${name}\n`)}); `
        : "";
      preparation[name] = {
        command: [
          process.execPath,
          "-e",
          `const fs = require('node:fs'); ${logged}${source}`,
        ],
        ...options,
      };
    }
    const planOwned =
      preparation.kind === "planned" && preparation.progress !== true;
    preparation.staging = {
      ownedPaths: this.#staging.ownedPaths ?? [
        "work.txt",
        ...(planOwned ? [preparation.plan.path] : []),
      ],
      stagedPaths: [...this.#staging.stagedPaths],
    };
    return preparation;
  }
}
