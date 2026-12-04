import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";
import { requestRunArtifact } from "../../test-support/support/runArtifacts.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { fixtureFiles as snapshot } from "../../test-support/support/startOriginObservation.ts";
import { installedStartSkills } from "../../test-support/support/startOriginInstallation.ts";
import {
  createStartOriginPreparationDirectory,
  prepareStartOrigin,
  startOriginArtifactKey,
  startOriginPreparationVariable,
} from "../../test-support/support/startOriginPreparation.ts";

const ownerVariable = "OPEN_DOUGH_DASHBOARD_ARTIFACT_OWNER";
let directory: string;

beforeEach(({ onTestFinished: finished }) => {
  directory = mkdtempSync(path.join(tmpdir(), "dough-start-origin-proof-"));
  const owned = directory;
  // Each case changes this process's environment; restore it however it ends.
  const inherited = Object.fromEntries(
    [startOriginPreparationVariable, ownerVariable, "TMPDIR"].map((name) => [
      name,
      process.env[name],
    ]),
  );
  finished(() => {
    for (const [name, value] of Object.entries(inherited)) {
      if (value === undefined) Reflect.deleteProperty(process.env, name);
      else process.env[name] = value;
    }
    rmSync(owned, { recursive: true, force: true });
  });
});

function cleanUpOrigins(): StartOrigin[] {
  const origins: StartOrigin[] = [];
  onTestFinished(() => {
    for (const origin of origins) origin.cleanup();
  });
  return origins;
}

test("successive preparations install current working-tree source without a persistent cache", async () => {
  const origins = cleanUpOrigins();
  const source = path.join(directory, "skills");
  const installedMarker = ".claude/skills/dough-execute-plan/current-source";
  for (const skill of installedStartSkills)
    mkdirSync(path.join(source, skill), { recursive: true });
  for (const value of ["first run", "changed working tree"]) {
    writeFileSync(
      path.join(source, "dough-execute-plan", "current-source"),
      value,
    );
    const prepared = createStartOriginPreparationDirectory();
    try {
      await prepareStartOrigin(
        prepared,
        "claude",
        queuedReadyRepository().please(),
        source,
      );
      process.env[startOriginPreparationVariable] = prepared;
      const origin = await startOrigin(queuedReadyRepository().please());
      origins.push(origin);
      expect(
        readFileSync(path.join(origin.project, installedMarker), "utf8"),
      ).toBe(value);
    } finally {
      rmSync(prepared, { recursive: true, force: true });
    }
  }
  const initial = origins[0];
  assert(initial);
  expect(
    readFileSync(path.join(initial.project, installedMarker), "utf8"),
  ).toBe("first run");
  Reflect.deleteProperty(process.env, startOriginPreparationVariable);
  Reflect.deleteProperty(process.env, ownerVariable);
  const fresh = await startOrigin(queuedReadyRepository().please());
  origins.push(fresh);
  expect(existsSync(path.join(fresh.project, installedMarker))).toBe(false);
  await fresh.takenByAnotherAgent();
  expect(await fresh.takenProfiles()).toHaveLength(1);
});

test("the shared Codex queued origin installs current working-tree skills without a release version", async () => {
  const origins = cleanUpOrigins();
  const origin = await startOrigin(queuedReadyRepository().please(), {
    host: "codex",
  });
  origins.push(origin);

  const installedSkills = path.join(origin.project, ".agents", "skills");
  const preparationSkill = path.join("dough-story-refinement", "SKILL.md");
  expect(
    existsSync(path.join(installedSkills, "dough-update", "VERSION")),
  ).toBe(false);
  expect(readFileSync(path.join(installedSkills, preparationSkill))).toEqual(
    readFileSync(
      path.join(repoRoot, "Distribution/src/skills", preparationSkill),
    ),
  );
});

test("failed preparation and initialization remove only owned state and retain unexpected errors", async () => {
  const peer = await startOrigin(queuedReadyRepository().please());
  cleanUpOrigins().push(peer);
  const peerFiles = snapshot(peer.machine);
  const shared = await requestRunArtifact(
    startOriginArtifactKey("claude", "queued"),
  );
  assert(shared);
  const prepared = createStartOriginPreparationDirectory();
  await expect(
    prepareStartOrigin(
      prepared,
      "claude",
      queuedReadyRepository().please(),
      path.join(directory, "missing-source"),
    ),
  ).rejects.toMatchObject({ code: "ENOENT" });
  expect(existsSync(prepared)).toBe(false);
  process.env["TMPDIR"] = directory;
  process.env[startOriginPreparationVariable] = path.join(
    directory,
    "missing-preparation",
  );
  await expect(
    startOrigin(queuedReadyRepository().please()),
  ).rejects.toMatchObject({ code: "ENOENT" });
  expect(readdirSync(directory)).toEqual([]);
  const broken = path.join(directory, "broken");
  cpSync(path.join(shared, "claude"), path.join(broken, "claude"), {
    recursive: true,
  });
  writeFileSync(
    path.join(broken, "claude", "config"),
    "broken configuration\n",
  );
  process.env[startOriginPreparationVariable] = broken;
  await expect(
    startOrigin(queuedReadyRepository().please()),
  ).rejects.toMatchObject({
    code: 128,
    stderr: expect.stringContaining("bad config line") as unknown,
  });
  expect(readdirSync(directory)).toEqual(["broken"]);
  expect(snapshot(peer.machine)).toEqual(peerFiles);
  await peer.originGit("fsck", "--full");
});
