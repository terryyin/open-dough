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
// session's start publishes it in the borrowed checkout; a story start makes
// its branch's worktree, unless a kept start already made it, and publishes
// its claim. After `refusingClaim`, a story start makes its worktree and stops
// with it as recovery, as when the origin refuses the claim push. After
// `takenBy`, an accepted start names the agent its claim assigned.
export class StartCommandBuilder {
  #claimRefused = false;

  /** @type {string | undefined} */
  #agent;

  /** @param {string} agent */
  takenBy(agent) {
    this.#agent = agent;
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
    return async (...[, args, { path: cwd }, operation]) => {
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
      const storyStart = !args.includes("--admit");
      const workspace = argument(args, "--workspace");
      if (storyStart && !existsSync(workspace))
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
        ...(agent === undefined ? {} : { agent }),
      });
    };
  }
}
