// The shared workspace choice (../../server/launchWorkspace.ts): a
// pure function of the execution checkout, the story's title, and the slugs
// already in use.

import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../../Distribution/tests/support/repository-checkout-work.mjs";
import { materializeLocalCheckout } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { takenSlugs } from "../../server/startGit.ts";
import { launchWorkspace, slugOf } from "../../server/launchWorkspace.ts";

const project = { path: "/home/dev/git/open-dough", shown: "~/git/open-dough" };

test("puts the workspace under .worktrees on a claude/ branch named for the title", () => {
  expect(
    launchWorkspace(
      project,
      "Start execution with mechanical preparation",
      new Set(),
      "claude",
    ),
  ).toEqual({
    workspace: {
      path: "/home/dev/git/open-dough/.worktrees/start-execution-with-mechanical-preparation",
      shown:
        "~/git/open-dough/.worktrees/start-execution-with-mechanical-preparation",
    },
    branch: "claude/start-execution-with-mechanical-preparation",
  });
});

test("numbers the slug when another workspace or branch already has it", () => {
  const taken = new Set(["fix-it", "fix-it-2"]);
  expect(launchWorkspace(project, "Fix it!", taken, "claude").branch).toBe(
    "claude/fix-it-3",
  );
  expect(
    launchWorkspace(project, "Fix it!", new Set(["other"]), "claude").branch,
  ).toBe("claude/fix-it");
  for (const title of ["", "???"])
    expect(
      launchWorkspace(
        project,
        title,
        new Set(["session", "session-2"]),
        "claude",
        "session",
      ).branch,
    ).toBe("claude/session-3");
});

test("makes a plain, bounded slug from any title", () => {
  expect(slugOf("  Café: naïve — “Résumé” & more  ")).toBe(
    "cafe-naive-resume-more",
  );
  expect(slugOf("!!!")).toBe("story");
  for (const title of ["", "   ", "???"])
    expect(slugOf(title, "session")).toBe("session");
  expect(slugOf("Tidy the README wording!", "session")).toBe(
    "tidy-the-readme-wording",
  );
  const long = slugOf(`${"word ".repeat(30)}end`);
  expect(long.length).toBeLessThanOrEqual(48);
  expect(long).not.toMatch(/^-|-$/);
});

test("Codex shares collisions across host branches and workspace folders", async () => {
  const checkout = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository.withRevision("base", { backlog: null }).please(),
  );
  onTestFinished(checkout.cleanup);
  const branchTip = { at: "2026-01-01T00:00:00Z", files: {} };
  await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .committingOnBranch("codex/fix-it", branchTip)
      .committingOnBranch("claude/fix-it-2", branchTip)
      .committingOnBranch("cursor/fix-it-3", branchTip)
      .please(),
  );
  const directory = checkout.integration;
  mkdirSync(path.join(directory, ".worktrees/fix-it-4"), { recursive: true });
  const folder = { path: directory, shown: "~/git/open-dough" };
  expect(
    launchWorkspace(folder, "Fix it!", await takenSlugs(folder), "codex"),
  ).toEqual({
    workspace: {
      path: path.join(directory, ".worktrees/fix-it-5"),
      shown: "~/git/open-dough/.worktrees/fix-it-5",
    },
    branch: "codex/fix-it-5",
  });
});
