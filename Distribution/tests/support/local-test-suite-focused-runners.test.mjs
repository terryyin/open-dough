import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  backend,
  fixture,
  gateRef,
  git,
  succeeded,
  until,
} from "./local-test-suite-fixtures.mjs";
import { repositoryAtAdmissionGate } from "./local-test-suite-gates.mjs";

test("an unfiltered Dashboard Backend Test run holds repository admission while its focused and listing runs stay independent", async (t) => {
  const { project, linked, observe } = await fixture(t);
  const first = observe("backend"),
    second = observe("repository");
  const owner = backend(t, linked, first);
  await until(
    "Dashboard Backend Test started",
    () =>
      existsSync(path.join(first, "start")) || owner.child.exitCode !== null,
  );
  assert.ok(existsSync(path.join(first, "start")), owner.output());
  const admission = git(project, "rev-parse", gateRef);
  const waiter = repositoryAtAdmissionGate(t, project, second);
  assert.equal(await waiter.gate, admission);
  const focus = observe("focus");
  writeFileSync(path.join(focus, "release"), "");
  await succeeded(backend(t, project, focus, ["-g", "needle"]));
  assert.ok(existsSync(path.join(focus, "start")));
  await succeeded(backend(t, project, observe("list"), ["--list"]));
  assert.equal(git(project, "rev-parse", gateRef), admission);
  assert.ok(!existsSync(path.join(second, "start-0")));
  writeFileSync(path.join(first, "release"), "");
  await succeeded(owner);
  await until("repository entered after Dashboard Backend Test", () =>
    existsSync(path.join(second, "start-0")),
  );
  writeFileSync(path.join(second, "release"), "");
  await succeeded(waiter);
});
