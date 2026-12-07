// @ts-check
// A stand-in for the installed `execution-start.mjs` at the dashboard's start
// command (`../../../dashboard/server/startCommand.ts` `StartCall["command"]`).
// It answers as the installed start prints: one line of JSON result on stdout,
// which `../../../dashboard/server/startResult.ts` `readStartResult` and the
// ad hoc admission's draft reader read.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

/** @typedef {NonNullable<import("../../../dashboard/server/startCommand.ts").StartCall["command"]>} StartCommand */
/** @typedef {import("../../../dashboard/server/startCommand.ts").StartCommandOutput} StartCommandOutput */
/** @typedef {NonNullable<Parameters<StartCommand>[3]>} StartOperation */

/**
 * @param {string} cwd
 * @param {...string} args
 */
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

/**
 * @param {readonly string[]} args
 * @param {string} name
 */
const argument = (args, name) => args[args.indexOf(name) + 1] ?? "";

/**
 * @param {Record<string, unknown>} result
 * @returns {StartCommandOutput}
 */
const printed = (result) => ({
  stdout: `${JSON.stringify(result)}\n`,
  stderr: "",
});

// The installed start answering at once on the project's HEAD. A draft
// describes the story an admitted session's start would publish; an admitted
// session's start publishes it; an unattached start (no `--identity`) prepares
// its workspace (the execution checkout under `--default-main`); a story or
// admitted session's start makes its branch's worktree, unless it exists, and
// a story start publishes its claim. After `refusingClaim`, a story start
// makes its worktree and stops with it as recovery, as when the origin refuses
// the claim push. After `takenBy`, an accepted start names the agent its claim
// assigned. After `holding`, a call of the held operation (the admission's
// `--admit` call is a `start`) answers only once `released` settles; `arrival`
// settles when the first such call reaches the command. After `stopping`, the
// first call of that operation stops with that status and error before any
// workspace, as the installed start prints a refusal; later calls answer as
// above.
export class StartCommandBuilder {
  #claimRefused = false;

  /** @type {{ operation: StartOperation, released: Promise<unknown> } | undefined} */
  #hold;

  #arrive = () => {};

  /** @type {Promise<void>} */
  arrival = new Promise((resolve) => {
    this.#arrive = resolve;
  });

  /** @type {string | undefined} */
  #agent;

  /** @param {string} agent */
  takenBy(agent) {
    this.#agent = agent;
    return this;
  }

  /**
   * @param {StartOperation} operation
   * @param {Promise<unknown>} released
   */
  holding(operation, released) {
    this.#hold = { operation, released };
    return this;
  }

  /** @type {{ operation: StartOperation, status: string, error: string } | undefined} */
  #stop;

  /**
   * @param {StartOperation} operation
   * @param {string} status
   * @param {string} error
   */
  stopping(operation, status, error) {
    this.#stop = { operation, status, error };
    return this;
  }

  refusingClaim() {
    this.#claimRefused = true;
    return this;
  }

  /** @returns {StartCommand} */
  please() {
    const claimRefused = this.#claimRefused;
    const agent = this.#agent;
    const hold = this.#hold;
    const arrive = this.#arrive;
    let stop = this.#stop;
    return async (...[, args, { path: cwd }, operation = "start"]) => {
      if (hold?.operation === operation) {
        arrive();
        await hold.released;
      }
      if (stop?.operation === operation) {
        const { status, error } = stop;
        stop = undefined;
        return printed({ ok: false, status, error });
      }
      const head = git(cwd, "rev-parse", "HEAD");
      if (operation === "draft")
        return printed({
          ok: true,
          status: "drafted",
          identity: "SEED-900#ad-hoc-work",
          link: ".planning/seeds/SEED-900-ad-hoc-work.md#ad-hoc-work",
          title: argument(args, "--title"),
          ownedDraft: {
            basis: head,
            goal: "Carry out the work requested in this session.",
          },
        });
      if (!args.includes("--identity"))
        return printed({
          ok: true,
          status: "prepared",
          startingRevision: head,
          fetched: head,
          ...(args.includes("--default-main")
            ? { role: "default-checkout" }
            : {}),
          ...(args.includes("--auto-land") ? { landing: "auto-land" } : {}),
        });
      const storyStart = !args.includes("--admit");
      const workspace = argument(args, "--workspace");
      if (!existsSync(workspace))
        git(
          cwd,
          "worktree",
          "add",
          "-b",
          argument(args, "--branch"),
          workspace,
        );
      if (claimRefused && storyStart)
        return printed({
          ok: false,
          status: "claim-failed",
          recovery: {
            workspace,
            branch: argument(args, "--branch"),
            startingRevision: head,
          },
        });
      return printed({
        ok: true,
        publishedSha: head,
        // A plan-selected start names the concrete mode; a fixture plan
        // decides none.
        ...(argument(args, "--mode") === "plan"
          ? { mode: "story-branch" }
          : {}),
        ...(agent === undefined ? {} : { agent }),
      });
    };
  }
}
