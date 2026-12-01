import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "../../test-support/support/pageTest.ts";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";
import { requestRunArtifact } from "../../test-support/support/runArtifacts.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { fixtureFiles as snapshot } from "../../test-support/support/startOriginObservation.ts";
import {
  createStartOriginPreparationDirectory,
  installedStartSkills,
  prepareStartOrigin,
  startOriginArtifactKey,
  startOriginPreparationVariable,
} from "../../test-support/support/startOriginPreparation.ts";

test("successive preparations install current working-tree source without a persistent cache", async () => {
  const directory = mkdtempSync(
    path.join(tmpdir(), "dough-start-source-proof-"),
  );
  const inherited = process.env[startOriginPreparationVariable];
  const owner = process.env["OPEN_DOUGH_DASHBOARD_ARTIFACT_OWNER"];
  const origins: StartOrigin[] = [];
  try {
    const source = path.join(directory, "skills");
    const installedMarker = ".claude/skills/dough-execute-plan/current-source";
    for (const skill of installedStartSkills) {
      cpSync(
        path.join(repoRoot, "Distribution", "src", "skills", skill),
        path.join(source, skill),
        { recursive: true },
      );
    }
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
    delete process.env["OPEN_DOUGH_DASHBOARD_ARTIFACT_OWNER"];
    const fresh = await startOrigin(queuedReadyRepository().please());
    origins.push(fresh);
    expect(existsSync(path.join(fresh.project, installedMarker))).toBe(false);
    await fresh.takenByAnotherAgent();
    expect(await fresh.takenProfiles()).toHaveLength(1);
  } finally {
    if (inherited === undefined)
      Reflect.deleteProperty(process.env, startOriginPreparationVariable);
    else process.env[startOriginPreparationVariable] = inherited;
    if (owner !== undefined)
      process.env["OPEN_DOUGH_DASHBOARD_ARTIFACT_OWNER"] = owner;
    for (const origin of origins) origin.cleanup();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("failed preparation and initialization remove only owned state and retain unexpected errors", async () => {
  const directory = mkdtempSync(
    path.join(tmpdir(), "dough-start-failure-proof-"),
  );
  const inherited = process.env[startOriginPreparationVariable];
  const previousTmp = process.env["TMPDIR"];
  const peer = await startOrigin(queuedReadyRepository().please());
  const peerFiles = snapshot(peer.machine);
  try {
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
      stderr: expect.stringContaining("bad config line"),
    });
    expect(readdirSync(directory)).toEqual(["broken"]);
    expect(snapshot(peer.machine)).toEqual(peerFiles);
    await peer.originGit("fsck", "--full");
  } finally {
    if (inherited === undefined)
      Reflect.deleteProperty(process.env, startOriginPreparationVariable);
    else process.env[startOriginPreparationVariable] = inherited;
    if (previousTmp === undefined) delete process.env["TMPDIR"];
    else process.env["TMPDIR"] = previousTmp;
    peer.cleanup();
    rmSync(directory, { recursive: true, force: true });
  }
});
