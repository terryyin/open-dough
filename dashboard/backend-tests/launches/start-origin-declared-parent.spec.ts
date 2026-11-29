import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { initializeStartOrigin } from "../../test-support/support/startOriginInitialization.ts";
import { git } from "../../test-support/support/startOriginObservation.ts";
import {
  prepareStartOrigin,
  startOriginPreparationVariable,
} from "../../test-support/support/startOriginPreparation.ts";

test("a shared start origin keeps the first revision as the declared parent of the third", async ({
  onTestFinished,
}) => {
  const directory = mkdtempSync(path.join(tmpdir(), "start-origin-parent-"));
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });
  const prepared = path.join(directory, "prepared");
  const origin = path.join(directory, "origin.git");
  const home = path.join(directory, "home");
  const project = path.join(directory, "project");
  mkdirSync(prepared);
  mkdirSync(home);

  const history = makeMe.aRepository.withRevision("first", {
    files: { "first.txt": "first\n" },
  });
  await prepareStartOrigin(prepared, "claude", history.please());
  const first = await git(
    path.join(prepared, "claude"),
    "rev-parse",
    "refs/heads/main",
  );
  vi.stubEnv(startOriginPreparationVariable, prepared);
  const revisions = await initializeStartOrigin(
    origin,
    home,
    project,
    "someone/declared-parent",
    "claude",
    history
      .withRevision("second", { files: { "second.txt": "second\n" } })
      .withRevision("third", {
        parents: ["first"],
        files: { "third.txt": "third\n" },
      })
      .please(),
  );

  const { second, third } = revisions;
  if (second === undefined || third === undefined)
    throw new Error("The shared origin did not create both later revisions.");

  expect(await git(project, "show", "-s", "--format=%P", second)).toBe(first);
  expect(
    await git(origin, "rev-list", "--parents", "-1", "refs/heads/main"),
  ).toBe(`${third} ${first}`);
});
