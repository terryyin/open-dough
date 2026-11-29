// @ts-check
// A stand-in for the installed `execution-start.mjs` at the dashboard's start
// command (`../../../dashboard/server/startCommand.ts` `StartCall["command"]`).
// It answers as the installed start prints: one line of JSON result on stdout,
// which `../../../dashboard/server/startResult.ts` `readStartResult` and the
// ad hoc admission's draft reader read.

import { execFileSync } from "node:child_process";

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
// its branch's worktree and publishes its claim.
export class StartCommandBuilder {
  /** @returns {StartCommand} */
  please() {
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
      if (!args.includes("--admit"))
        git(
          cwd,
          "worktree",
          "add",
          "-b",
          argument(args, "--branch"),
          argument(args, "--workspace"),
        );
      return printed({ ok: true, publishedSha: head });
    };
  }
}
