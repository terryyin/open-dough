// Concurrent installed starts each own a private copy of the run's prepared
// origin: edits, pushes, object writes and cleanup on one copy leave peers,
// later copies and the shared preparation unchanged.
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeAll, expect, test } from "vitest";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { requestRunArtifact } from "../../test-support/support/runArtifacts.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import {
  fixtureFiles as snapshot,
  git,
  objectPack as pack,
  publishPrivateOriginFiles,
} from "../../test-support/support/startOriginObservation.ts";
import { startOriginArtifactKey } from "../../test-support/support/startOriginPreparation.ts";

let prepared: string;
let before: ReturnType<typeof snapshot>;

beforeAll(async () => {
  const directory = await requestRunArtifact(
    startOriginArtifactKey("codex", "queued"),
  );
  assert(directory);
  prepared = directory;
  before = snapshot(prepared);
});

test("concurrent installed starts edit, publish and clean private repositories without changing peers or later instances", async () => {
  const origins: StartOrigin[] = [];
  try {
    const [first, second] = await Promise.all([
      startOrigin(queuedReadyRepository().please(), {
        repository: "someone/first",
        projectId: "first",
        host: "codex",
      }),
      startOrigin(queuedReadyRepository().please(), {
        repository: "someone/second",
        projectId: "second",
        host: "cursor",
      }),
    ]);
    origins.push(first, second);
    for (const origin of origins) {
      await expect(
        git(origin.project, "config", "--get", "branch.main.remote"),
      ).rejects.toMatchObject({ code: 1 });
      expect(
        await git(origin.project, "for-each-ref", "--format=%(refname)"),
      ).toBe("refs/heads/main\nrefs/remotes/origin/main");
      expect(
        await origin.originGit("for-each-ref", "--format=%(refname)"),
      ).toBe("refs/heads/main\n");
    }
    const baseline = await first.originGit("rev-parse", "main");
    await Promise.all(origins.map((origin) => origin.takenByAnotherAgent()));
    for (const origin of origins) {
      expect(await origin.originGit("rev-parse", "main")).not.toBe(baseline);
      expect(await origin.takenProfiles()).toHaveLength(1);
    }
    await Promise.all(
      origins.map(async (origin, index) => {
        await publishPrivateOriginFiles(origin, String(index));
        expect(await origin.originGit("show", "private:private")).toBe(
          String(index),
        );
        expect(
          readFileSync(path.join(origin.machine, "home", "private"), "utf8"),
        ).toBe(String(index));
      }),
    );
    const peerFiles = snapshot(second.machine);
    const peerRefs = await second.originGit("show-ref");
    await first.originGit("config", "test.private", "first");
    await git(first.project, "config", "test.private", "first");
    const packs = [
      pack(path.join(prepared, "codex")),
      pack(first.origin),
      pack(path.join(first.project, ".git")),
      pack(second.origin),
      pack(path.join(second.project, ".git")),
    ] as const;
    expect(new Set(packs.map((file) => statSync(file).ino)).size).toBe(
      packs.length,
    );
    chmodSync(packs[1], 0o644);
    writeFileSync(packs[1], "arbitrary writable object bytes");
    await git(first.project, "fsck", "--full");
    expect(snapshot(second.machine)).toEqual(peerFiles);
    expect(await second.originGit("show-ref")).toBe(peerRefs);
    first.cleanup();
    expect(existsSync(first.machine)).toBe(false);
    expect(snapshot(second.machine)).toEqual(peerFiles);
    await second.originGit("fsck", "--full");
    const later = await startOrigin(queuedReadyRepository().please(), {
      repository: "someone/later",
      projectId: "later",
      host: "cursor",
    });
    origins.push(later);
    expect(await later.originGit("rev-parse", "main")).toBe(baseline);
    expect(await later.takenProfiles()).toEqual([]);
    expect(existsSync(path.join(later.project, "private"))).toBe(false);
    expect(existsSync(path.join(later.machine, "home", "private"))).toBe(false);
    const laterFiles = snapshot(later.machine);
    second.cleanup();
    expect(snapshot(later.machine)).toEqual(laterFiles);
    await later.originGit("fsck", "--full");
    expect(snapshot(prepared)).toEqual(before);
  } finally {
    for (const origin of origins) origin.cleanup();
  }
});
