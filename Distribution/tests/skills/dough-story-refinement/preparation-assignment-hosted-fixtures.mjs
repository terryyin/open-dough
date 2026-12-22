// Preparation starts from a cloud host's clone.
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  asHostedClone,
  hostedClaude,
  hostedInput,
  launch,
  launchOf,
} from "../dough-execute-plan/hosted-start-test-fixtures.mjs";
import { remoteSubjects } from "./preparation-assignment-recovery-fixtures.mjs";
import {
  identityC,
  profileOf,
  remoteProfileNames,
  revParse,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";

export {
  branchesOf,
  environment,
  hostedClaude,
  launchOf,
  standing,
} from "../dough-execute-plan/hosted-start-test-fixtures.mjs";

export const branch = "prep/c";

export const pinnedAt = (revision, changes = {}) =>
  hostedInput({
    revision,
    identity: identityC,
    workflow: "refinement",
    ...changes,
  });

// A hosted clone of a trunk with story C queued, and a start from it in a
// workspace that does not exist yet.
export async function hostedClone(t) {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const clone = await asHostedClone(trunk);
  const workspace = join(trunk.fixture, "prep-c");
  const start = (extra, { env = hostedClaude, at = workspace } = {}) =>
    startPreparation(
      { ...trunk, integration: null },
      at,
      identityC,
      ["--repository", clone, "--branch", branch, ...extra],
      { env },
    );
  return { trunk, clone, workspace, start };
}

// Origin holds exactly one announcement, made on `pin`.
export async function assertAnnouncedOnceOn(trunk, pin, sha) {
  const subjects = await remoteSubjects(trunk);
  assert.equal(
    subjects.filter((subject) => subject.startsWith("Announce preparation"))
      .length,
    1,
  );
  assert.equal(await revParse(trunk.origin, `${sha}^`), pin);
  assert.deepEqual(await remoteProfileNames(trunk), [profileOf("Yui")]);
  assert.equal(await launchOf(trunk, sha), launch);
}
