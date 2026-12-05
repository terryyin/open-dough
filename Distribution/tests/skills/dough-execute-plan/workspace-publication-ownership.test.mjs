// Who owns a published Taken claim: the commit that moved the identity into
// Taken names its publisher in a trailer, and identical Taken text without
// that trailer is no ownership. Startup and claim publication stop on any
// claim they do not own (workspace-publication-race.test.mjs proves a rival
// publisher's stop through claim publication).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  takenBacklog,
} from "../../support/queued-repository.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import {
  claimCommitMessage,
  claimProvenance,
  classifyOwnership,
} from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";

const candidateSha = "c".repeat(40);
const claimed = { sha: "a".repeat(40), publisher: "publisher-a" };

for (const { name, facts, ownership } of [
  { name: "an identity not Taken", facts: {}, ownership: "absent" },
  {
    name: "a claim without a publisher",
    facts: { provenance: { sha: claimed.sha, publisher: undefined } },
    ownership: "ambiguous",
  },
  {
    name: "another publisher's claim",
    facts: { provenance: claimed, publisherId: "publisher-b" },
    ownership: "other",
  },
  {
    name: "the publisher's own published candidate",
    facts: {
      provenance: claimed,
      publisherId: "publisher-a",
      candidateSha: claimed.sha,
    },
    ownership: "owned",
  },
  {
    name: "a claim the publisher's candidate preceded",
    facts: {
      provenance: claimed,
      publisherId: "publisher-a",
      candidateSha,
      candidateIsAncestor: true,
    },
    ownership: "owned",
  },
  {
    name: "the publisher's claim beside an unrelated candidate",
    facts: {
      provenance: claimed,
      publisherId: "publisher-a",
      candidateSha,
      candidateIsAncestor: false,
    },
    ownership: "ambiguous",
  },
])
  test(`ownership of ${name} is ${ownership}`, () => {
    assert.equal(classifyOwnership(facts), ownership);
  });

for (const { name, message, trailers } of [
  {
    name: "a claim commit names its publisher",
    message: claimCommitMessage(storyA.identity, "publisher-a"),
    trailers: { publisher: "publisher-a", identity: storyA.identity },
  },
  {
    name: "identical Taken text without a claim trailer names no publisher",
    message: `Take queued work: ${storyA.identity}`,
    trailers: { publisher: undefined, identity: undefined },
  },
])
  test(`provenance: ${name}`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      queuedReadyRepository()
        .withRevision("taken", {
          message,
          backlog: takenBacklog(storyA, [storyB]),
        })
        .withRevision("later", { files: { "later.txt": "later\n" } })
        .please(),
    );
    assert.deepEqual(
      await claimProvenance(trunk.integration, "HEAD", storyA.identity),
      { sha: trunk.revisions.taken, ...trailers },
    );
  });
