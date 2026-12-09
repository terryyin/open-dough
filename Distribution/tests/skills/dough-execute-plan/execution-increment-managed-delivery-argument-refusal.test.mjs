// Arguments the installed commands refuse before anything is published or
// observed: `deliver` refuses each retired flag, and `stream` refuses a
// valueless --coordinator.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  createManagedFixture,
  watchCount,
} from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { deliverThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";

const trunkTarget = "refs/heads/main";

for (const [flag, value] of [
  ["--preferred-alias", ".claude"],
  ["--max-duration-ms", "60000"],
]) {
  test(`installed delivery refuses ${flag} before publication or observation`, async (t) => {
    const fixture = await createManagedFixture();
    t.after(fixture.cleanup);

    const { code, stderr, delivered } = await deliverThroughCli(fixture, {
      base: fixture.trunkSha,
      extra: [flag, value],
    });

    assert.equal(code, 2);
    assert.equal(stderr.trim(), `invalid argument ${flag}`);
    assert.equal(delivered, null);
    assert.equal(
      await lsRemoteSha(fixture.origin, trunkTarget),
      fixture.trunkSha,
    );
    assert.equal(existsSync(fixture.storage), false);
  });
}

test("deliver rejects --codex-bridge-available as an unknown flag", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);

  for (const extra of [
    ["--codex-bridge-available"],
    ["--codex-bridge-available", "--authority", "publish"],
  ]) {
    const result = await deliverThroughCli(fixture, {
      host: "codex",
      base: fixture.trunkSha,
      extra,
    });
    assert.equal(result.code, 2);
    assert.equal(result.delivered, null);
    assert.match(result.stderr, /invalid argument --codex-bridge-available/);
  }
  assert.equal(
    await lsRemoteSha(fixture.origin, trunkTarget),
    fixture.trunkSha,
  );
  assert.equal(existsSync(fixture.storage), false);
});

test("stream refuses --coordinator without a value and arms nothing", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);

  for (const tail of [["--coordinator"], ["--coordinator", "--other"]]) {
    const result = await promisify(execFile)(
      process.execPath,
      [
        join(fixture.skill, "scripts/ci-mailbox.mjs"),
        "stream",
        "--execution",
        "owner/project",
        "main",
        ...tail,
      ],
      { env: fixture.env },
    ).catch((error) => error);
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /Expected --coordinator VALUE/);
  }
  assert.equal(watchCount(fixture.storage), 0);
});
