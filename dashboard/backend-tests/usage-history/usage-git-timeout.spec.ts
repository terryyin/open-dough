// Usage Git reads must finish: a checkout whose Git listing never returns is
// missing evidence, and a later read of that same folder does not wait again.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { usageGit } from "../../server/usageGit.ts";

test("usage Git returns a checkout origin", async () => {
  const repository = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository.withRevision("now").please(),
  );
  onTestFinished(repository.cleanup);
  const cwd = repository.integration;
  execFileSync(
    "git",
    ["remote", "add", "origin", "https://example.test/usage.git"],
    { cwd },
  );
  expect(await usageGit(cwd, ["remote", "get-url", "origin"])).toBe(
    "https://example.test/usage.git",
  );
});

test("usage Git treats a hung checkout as missing evidence and does not wait again", async () => {
  const bin = mkdtempSync(path.join(tmpdir(), "usage-git-hang-"));
  const hungCwd = mkdtempSync(path.join(tmpdir(), "usage-git-hung-cwd-"));
  onTestFinished(() => {
    rmSync(bin, { recursive: true, force: true });
    rmSync(hungCwd, { recursive: true, force: true });
  });
  const stub = path.join(bin, "git");
  writeFileSync(stub, "#!/bin/sh\nexec sleep 30\n");
  chmodSync(stub, 0o755);
  vi.stubEnv("PATH", `${bin}${path.delimiter}${process.env["PATH"] ?? ""}`);
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });

  const started = Date.now();
  expect(
    await usageGit(hungCwd, ["remote", "get-url", "origin"], 300),
  ).toBeUndefined();
  expect(Date.now() - started).toBeLessThan(2_000);

  const again = Date.now();
  expect(
    await usageGit(hungCwd, ["rev-parse", "--git-common-dir"], 300),
  ).toBeUndefined();
  expect(Date.now() - again).toBeLessThan(200);
});
