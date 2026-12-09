// Interrupted registration on Codex recovers only the stream its coordinator
// retained: installed `stream` and `resume`, real workers, and a bare remote
// that already accepted the increment. Streams and the accepted revision are
// starting conditions only; every registration below is a product outcome.
import assert from "node:assert/strict";
import { test } from "node:test";
import { publishMailboxEvent } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import {
  readDeliveryProgress,
  readMailboxEvents,
  readWorkerIdentity,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { resumeThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import {
  armStream,
  isLiveStream,
  retained,
} from "./execution-increment-managed-delivery-codex-test-fixtures.mjs";
import {
  coverage,
  revisions,
} from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { acceptedBesideSibling } from "./execution-increment-managed-delivery-resume-owner-test-fixtures.mjs";
import { createManagedFixture } from "./execution-increment-managed-delivery-test-fixtures.mjs";

test("a Codex resume registers its accepted increment once on the stream its coordinator retained while a sibling stream observes the same target", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);
  // A sibling coordinator's live stream, armed first, and an accepted
  // increment no stream was told about.
  const sibling = await armStream(fixture, { coordinator: "sibling" });
  const { accepted, assertAcceptedAndSiblingUntouched } =
    await acceptedBesideSibling(fixture, sibling.directory, (directory) =>
      isLiveStream(fixture, directory),
    );
  const publisher = await armStream(fixture, { coordinator: "publisher" });
  // A failure the publisher has not acknowledged yet.
  publishMailboxEvent(publisher.directory, {
    type: "CI_FAILURE",
    runId: "run:unread",
    attempt: 1,
    sha: accepted,
  });
  const progress = readDeliveryProgress(publisher.directory);

  // The interrupted resume, then a repeated one.
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await resumeThroughCli(fixture, {
      candidate: accepted,
      suffixBase: fixture.trunkSha,
      host: "codex",
      extra: retained("publisher", publisher.directory),
    });
    await assertAcceptedAndSiblingUntouched(result, 2);
    assert.equal(result.resumed.observation.state, "recovered");
    assert.equal(result.resumed.observation.directory, publisher.directory);
    assert.deepEqual(coverage(publisher.directory), revisions(accepted));
  }
  assert.equal(readMailboxEvents(publisher.directory).length, 1);
  assert.deepEqual(readDeliveryProgress(publisher.directory), progress);
  assert.equal(readWorkerIdentity(publisher.directory).pid, publisher.pid);
});
