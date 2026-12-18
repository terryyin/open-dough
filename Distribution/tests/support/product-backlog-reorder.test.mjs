import assert from "node:assert/strict";
import { test } from "node:test";
import { reorderQueue } from "../../src/skills/dough-product-backlog/scripts/product-backlog-place.mjs";
import {
  architecture,
  arrangedBacklog,
  backlog,
  backlogOf,
  queued,
  skipRetrospective,
  takenEntry,
  takenStory,
  trunkQueue,
} from "./product-backlog-fixture.mjs";

test("reordering changes only the priority of the linked queue entries", () => {
  const [a, b, c] = queued;
  const order = [skipRetrospective, architecture, trunkQueue];
  assert.deepEqual(reorderQueue(arrangedBacklog, order), {
    changed: true,
    source: backlogOf([takenEntry], [b, c, a]),
  });
});

test("reordering keeps blank lines, mixed line endings and no final newline", () => {
  const [a, b, c] = queued;
  const header = "# Project\n## Taken\r\n\r\n## Backlog list\r\n\r\n";
  const source = `${header}${a}\r\n\r\n${b}\n\n${c}`;
  const result = reorderQueue(source, [
    architecture,
    skipRetrospective,
    trunkQueue,
  ]);
  assert.equal(result.source, `${header}${c}\r\n\r\n${b}\n\n${a}`);
});

test("an identical order leaves no change to commit", () => {
  const order = [trunkQueue, skipRetrospective, architecture];
  assert.deepEqual(reorderQueue(arrangedBacklog, order), {
    changed: false,
    source: backlog,
  });
});

test("reordering refuses missing, repeated, unknown and Taken stories", () => {
  const pair = [skipRetrospective, trunkQueue];
  assert.throws(() => reorderQueue(arrangedBacklog, pair), /missing.*SEED-004/);
  assert.throws(
    () => reorderQueue(arrangedBacklog, [...pair, trunkQueue]),
    /repeated/,
  );
  assert.throws(
    () => reorderQueue(arrangedBacklog, [...pair, "unknown"]),
    /"unknown" is in neither/,
  );
  assert.throws(
    () => reorderQueue(arrangedBacklog, [...pair, takenStory]),
    /is Taken/,
  );
});
