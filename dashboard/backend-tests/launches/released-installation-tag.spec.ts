// The released installation's tag source against a local bare origin that does
// not hold the pinned tag: no branch or working-tree fallback.
import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  installRelease,
  pinnedRelease,
} from "../../test-support/support/taggedInstallation.ts";

test("a pinned tag its origin lacks fails naming the tag and leaves no installation", async () => {
  const checkout = await materializeRepository(
    makeMe.aRepository.withRevision("untagged", { backlog: null }).please(),
  );
  onTestFinished(checkout.cleanup);
  const work = path.join(checkout.fixture, "tmp");
  mkdirSync(work);
  vi.stubEnv("TMPDIR", work);
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });

  await expect(
    installRelease(checkout.integration, pinnedRelease, "codex"),
  ).rejects.toThrow(`Release tag ${pinnedRelease.tag} is unavailable`);
  expect(readdirSync(work)).toEqual([]);
});
