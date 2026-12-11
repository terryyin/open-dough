// How a typed start asks the real installed command for the story's execution
// mode, and how it reads the mode the command accepted.
import { renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { started } from "../../server/launchStart.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { startStore } from "../../server/startStore.ts";
import { test } from "../../test-support/support/executionStartTest.ts";
import {
  queuedIdentity,
  queuedTitle,
  startOrigin,
  trunkDecidedRepository,
} from "../../test-support/support/startOrigin.ts";
import { pinnedRelease } from "../../test-support/support/taggedInstallation.ts";

const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository().please();
const story = { identity: queuedIdentity, title: queuedTitle };
const defaultRequest = makeMe.aLaunchRequest.executing(story).please();

describe("an installation released without plan selection", () => {
  // Preparing the real pinned release can exceed the default on a cold CI checkout.
  test(
    "keeps the explicit Story Branch request",
    { timeout: 30_000 },
    async ({ onTestFinished }) => {
      const released = await startOrigin(repository, {
        host: "codex",
        release: pinnedRelease,
      });
      onTestFinished(() => {
        released.cleanup();
      });
      const home = path.join(released.machine, "home");
      const result = await started(
        source,
        makeMe.aLaunchRequest.executing({ ...story, host: "codex" }).please(),
        { path: released.project, shown: "~/git/open-dough" },
        new StartProgress(),
        {
          store: () => startStore("execution", home),
          env: { ...process.env, HOME: home },
        },
        "start-attempt",
      );

      expect(result).toMatchObject({
        kind: "established",
        handoff: { established: { start: { mode: "story-branch" } } },
      });
      expect(await released.takenProfiles()).toEqual([
        expect.objectContaining({
          mode: "story-branch",
          branch: "codex/prepare-the-queued-start",
        }),
      ]);
    },
  );
});

test.extend({ originRepository: trunkDecidedRepository })(
  "a plan-selected acceptance that names no mode is not taken as Story Branch",
  async ({ origin, folder, store, inputs }) => {
    const script = path.join(
      origin.project,
      ".claude/skills/dough-execute-plan/scripts/execution-start.mjs",
    );
    renameSync(script, path.join(path.dirname(script), "real-start.mjs"));
    // The receipt loses its concrete mode on the way to the Dashboard.
    writeFileSync(
      script,
      `const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) =>
  write(String(chunk).replace(/,"mode":"[a-z-]+"|"mode":"[a-z-]+",?/, ""), ...rest);
process.argv[1] = new URL("./real-start.mjs", import.meta.url).pathname;
await import("./real-start.mjs");
`,
    );

    const result = await started(
      source,
      defaultRequest,
      folder,
      new StartProgress(),
      inputs,
      "start-attempt",
    );

    expect(result).toMatchObject({
      kind: "stopped",
      result: { kind: "failed", reason: "start-refused" },
    });
    expect(
      (await store.kept(source.id, queuedIdentity))?.start,
    ).toBeUndefined();
  },
);
