// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { makeMe } from "../support/makeMe.mjs";
import { materializeLocalCheckout } from "../support/repository-fixture.mjs";

test("resolve-url picks the annotated highest numeric release regardless of the tag date or higher untagged head", async (t) => {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "resolve-url-")));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request } = makeMe.anInstallRelease.in(directory).please();
  const { integration, revisions } = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository
      .withRevision("first", {
        backlog: null,
        release: makeMe.aRelease
          .withInstallPayload(request)
          .with({
            version: "0.1.1",
            taggedAt: "2026-06-01T00:00:00",
            marker: "first",
          })
          .please(),
      })
      .withRevision("previous", {
        release: makeMe.aRelease
          .withInstallPayload(request)
          .with({
            version: "0.1.2",
            taggedAt: "2026-09-01T00:00:00",
            marker: "previous",
          })
          .please(),
      })
      .withRevision("latest", {
        release: makeMe.aRelease
          .withInstallPayload(request)
          .with({
            version: "0.1.10",
            taggedAt: "2020-01-01T00:00:00",
            marker: "latest",
          })
          .please(),
      })
      .withRevision("higher untagged head", {
        files: { VERSION: "0.9.9\n" },
        tags: ["not-a-release", "v99.0.0-rc.1"],
      })
      .please(),
    { at: join(directory, "tagged source") },
  );
  // Exercise the system Bash 3.2 adapter as well as the Node selection.
  const result = spawnSync(
    "/bin/bash",
    [
      fileURLToPath(
        new URL("../../src/install/open-dough-release.sh", import.meta.url),
      ),
      "resolve-url",
      integration,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.equal(result.stdout, `v0.1.10\t${revisions.latest}\t0.1.10\n`);
});
