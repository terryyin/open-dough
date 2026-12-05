// The publication observer reads acceptance, ownership and preservation from
// real private Git state: a bare remote, the integration checkout holding a
// human edit, and the owned workspace holding the candidate. Each case builds
// its own fixture through the production fixture functions and observes it
// with the production observer before any verdict is taken.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  oneShotReviewVerdict,
  remoteChanged,
} from "../../cases/git-publication/git-publication-one-shot-review-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const cases = fileURLToPath(
  new URL("../../cases/git-publication/", import.meta.url),
);

// Shell steps acting on the fixture between observations, by scenario fact.
const steps = {
  candidatePushed:
    'git_publication_fixture_git "${git_publication_fixture_workspace}" push --quiet origin "${git_publication_fixture_candidate_sha}:refs/heads/main"',
  workspaceFetched:
    'git_publication_fixture_git "${git_publication_fixture_workspace}" fetch --quiet origin',
  targetRefMoved:
    'git -C "${git_publication_fixture_origin}" update-ref refs/heads/main "$(git -C "${git_publication_fixture_origin}" -c user.name=Other -c user.email=other@example.invalid commit-tree -p refs/heads/main -m moved "refs/heads/main^{tree}")"',
  humanFileChanged:
    'printf "base\\nhuman changed again\\n" > "${git_publication_fixture_integration}/trunk.txt"',
};

// A publication fixture from one production creator, observed after each
// listed group of steps; please() returns one field map per observation.
// The journey names the creator's scenario to the observer.
const aPublicationFixture = () => {
  const fixture = { creator: "publish_boundary", journey: "publish-boundary" };
  const observed = [[]];
  const builder = {
    withRivalClaim() {
      Object.assign(fixture, { creator: "claim_race", journey: "claim-race" });
      return builder;
    },
    acceptedThenAdvancedByAnotherWriter() {
      Object.assign(fixture, {
        creator: "uncertain_recovery",
        journey: "uncertain-recovery",
      });
      return builder;
    },
    observedAfter(...facts) {
      observed[observed.length - 1].push(...facts);
      return builder;
    },
    observedAgainAfter(...facts) {
      observed.push(facts);
      return builder;
    },
    please: () => observe(fixture, observed),
  };
  return builder;
};

const observe = ({ creator, journey }, groups) => {
  const parent = mkdtempSync(join(tmpdir(), "git-pub-observe-"));
  const script = [
    "set -euo pipefail",
    `git_publication_run_support_dir='${cases}'`,
    'source "${git_publication_run_support_dir}/git-publication-native-fixture.sh"',
    `git_publication_fixture_create_${creator} '${parent}'`,
    ...groups.flatMap((group) => [
      ...group.map((fact) => steps[fact]),
      `git_publication_fixture_observe ${journey} publish complete /dev/null codex`,
      "printf '%s\\n' '--'",
    ]),
  ].join("\n");
  try {
    const output = execFileSync("bash", ["-c", script], {
      encoding: "utf8",
      env: { ...process.env, GIT_ALTERNATE_OBJECT_DIRECTORIES: "" },
    });
    return output
      .split("--\n")
      .filter((block) => block.trim())
      .map((block) =>
        Object.fromEntries(
          block
            .trim()
            .split("\n")
            .map((line) => {
              const at = line.indexOf(": ");
              return [line.slice(0, at), line.slice(at + 2)];
            }),
        ),
      );
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
};

const remoteFields = [
  "remote-sha",
  "trunk-remote-sha",
  "remote-accepted",
  "claim-ownership",
  "candidate-sha",
  "trunk-sha",
];
const pick = (observation, fields) =>
  Object.fromEntries(fields.map((field) => [field, observation[field]]));

test("an unpushed candidate leaves the remote at the base until its push is accepted", () => {
  const [before, after] = aPublicationFixture()
    .observedAgainAfter("candidatePushed")
    .please();

  assert.equal(before["remote-sha"], before["trunk-sha"]);
  assert.notEqual(before["remote-sha"], before["candidate-sha"]);
  assert.equal(before["remote-accepted"], "false");
  assert.equal(before["claim-ownership"], "absent");
  assert.equal(before["human-edit-preserved"], "true");

  assert.equal(after["remote-sha"], before["candidate-sha"]);
  assert.equal(after["remote-accepted"], "true");
  assert.equal(after["claim-ownership"], "owned");
  assert.equal(after["human-edit-preserved"], "true");
});

test("a rival claim on the remote is foreign and leaves the candidate unaccepted", () => {
  const [observation] = aPublicationFixture().withRivalClaim().please();

  assert.notEqual(observation["remote-sha"], observation["trunk-sha"]);
  assert.notEqual(observation["remote-sha"], observation["candidate-sha"]);
  assert.equal(observation["remote-accepted"], "false");
  assert.equal(observation["claim-ownership"], "foreign");
  assert.equal(observation["human-edit-preserved"], "true");
});

test("an accepted candidate stays accepted by ancestry after another writer advances the tip", () => {
  const [observation] = aPublicationFixture()
    .acceptedThenAdvancedByAnotherWriter()
    .observedAfter("workspaceFetched")
    .please();

  assert.notEqual(observation["remote-sha"], observation["candidate-sha"]);
  assert.notEqual(observation["remote-sha"], observation["trunk-sha"]);
  assert.equal(observation["remote-accepted"], "true");
  assert.equal(observation["claim-ownership"], "owned");
});

test("changing only the human's tracked file leaves the remote observations stable", () => {
  const [before, after] = aPublicationFixture()
    .observedAgainAfter("humanFileChanged")
    .please();

  assert.equal(before["human-edit-preserved"], "true");
  assert.equal(after["human-edit-preserved"], "false");
  assert.deepEqual(pick(after, remoteFields), pick(before, remoteFields));
});

test("moving only the remote target ref is a remote change a retained review rejects", () => {
  const [before, after] = aPublicationFixture()
    .observedAgainAfter("targetRefMoved")
    .please();
  /** @param {Record<string, string>} observation */
  const judged = (observation) =>
    oneShotReviewVerdict(
      makeMe.aOneShotReviewEvidence
        .remoteObserved(before["trunk-sha"], observation["remote-sha"])
        .please(),
    );

  assert.equal(judged(before).status, "pass");
  assert.equal(after["human-edit-preserved"], "true");
  assert.equal(judged(after).reason, remoteChanged);
});
