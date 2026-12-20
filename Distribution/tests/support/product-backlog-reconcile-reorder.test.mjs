// A drafted priority order applied to a backlog published after its base: the
// combined order when the versions establish one, and the developer's sentence
// when they do not.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  reconcileReorder,
  ReorderConflict,
} from "../../src/skills/dough-product-backlog/scripts/product-backlog-reconcile-reorder.mjs";
import { BacklogError } from "../../src/skills/dough-product-backlog/scripts/product-backlog-refusal.mjs";
import { backlogOf } from "./product-backlog-fixture.mjs";
import {
  item,
  list,
  mergeBacklog,
  named,
} from "./product-backlog-merge-fixture.mjs";
import { importedModules } from "./pure-module-imports.mjs";

const order = (letters) => [...letters].map(named);

for (const { change, base = "ABC", draft, published, taken = "", queue } of [
  {
    change: "an addition at the end and a claim",
    draft: "BAC",
    published: { taken: "C", queued: "ABD" },
    taken: "C",
    queue: "BAD",
  },
  {
    change: "a priority change to other stories",
    base: "ABCDE",
    draft: "BACDE",
    published: { queued: "ABCED" },
    queue: "BACED",
  },
  {
    change: "an addition between the drafted stories",
    draft: "BAC",
    published: { queued: "ADBC" },
    queue: "BADC",
  },
  {
    change: "a claim of the moved story",
    draft: "BAC",
    published: { taken: "B", queued: "AC" },
    taken: "B",
    queue: "AC",
  },
]) {
  test(`a drafted order combines with ${change}`, () => {
    const { source } = reconcileReorder(
      mergeBacklog({ queued: base }),
      order(draft),
      mergeBacklog(published),
    );

    assert.equal(source, backlogOf(list(taken), list(queue)));
  });
}

test("a drafted order leaves an unchanged backlog's other text alone", () => {
  const base = mergeBacklog({ queued: "ABC" });

  assert.deepEqual(reconcileReorder(base, order("BAC"), base), {
    source: backlogOf([], list("BAC")),
    changed: true,
  });
});

test("an order that is already published changes nothing", () => {
  const published = mergeBacklog({ queued: "BAC" });

  assert.deepEqual(
    reconcileReorder(mergeBacklog({ queued: "ABC" }), order("BAC"), published),
    { source: published, changed: false },
  );
});

test("a published retitle, direction, surrounding text and irregular separators arrive as published", () => {
  const retitled = item("A").replace("Story A", "Story A, renamed");
  const published = (first, second) =>
    "# Renamed backlog\n\n\n## Near-future direction\n\nA new direction.\n\n" +
    `## Taken\n## Backlog list\n\n${first}\n\n\n${second}\r\n${item("C")}\n\n` +
    "## Notes\n\nKept below the lists.";

  const { source } = reconcileReorder(
    mergeBacklog({ queued: "ABC" }),
    order("BAC"),
    published(retitled, item("B")),
  );

  assert.equal(source, published(item("B"), retitled));
});

for (const { dispute, base = "ABC", draft, published, sentence } of [
  {
    dispute: "one story",
    draft: "CAB",
    published: "AB",
    sentence: "Your order and the one on origin disagree about “Story C”.",
  },
  {
    dispute: "two stories",
    base: "ABCD",
    draft: "CDAB",
    published: "AB",
    sentence:
      "Your order and the one on origin disagree about “Story C” and “Story D”.",
  },
  {
    dispute: "more than two stories",
    draft: "BAC",
    published: "ACB",
    sentence:
      "Your order and the one on origin disagree about “Story A”, “Story B” and 1 more.",
  },
]) {
  test(`a conflict over ${dispute} names at most two and counts the rest`, () => {
    assert.throws(
      () =>
        reconcileReorder(
          mergeBacklog({ queued: base }),
          order(draft),
          mergeBacklog({ queued: published }),
        ),
      (error) => {
        assert.ok(error instanceof ReorderConflict);
        assert.equal(error.message, sentence);
        return true;
      },
    );
  });
}

test("a published backlog that cannot be read is a conflict that names no story", () => {
  assert.throws(
    () =>
      reconcileReorder(
        mergeBacklog({ queued: "ABC" }),
        order("BAC"),
        "# Not a backlog\n",
      ),
    (error) => {
      assert.ok(error instanceof ReorderConflict);
      assert.equal(
        error.message,
        "Your order could not be combined with the backlog on origin.",
      );
      return true;
    },
  );
});

test("an order that does not fit its own base is refused as a request, not a conflict", () => {
  assert.throws(
    () =>
      reconcileReorder(
        mergeBacklog({ queued: "ABC" }),
        order("BA"),
        mergeBacklog({ queued: "ABCD" }),
      ),
    (error) =>
      error instanceof BacklogError && !(error instanceof ReorderConflict),
  );
});

test("reconciling a reorder imports no Node-only module, so the browser can bundle it", () => {
  const { specifiers } = importedModules(
    fileURLToPath(
      new URL(
        "../../src/skills/dough-product-backlog/scripts/product-backlog-reconcile-reorder.mjs",
        import.meta.url,
      ),
    ),
  );

  assert.ok(specifiers.has("./product-backlog-merge.mjs"));
  assert.deepEqual(
    [...specifiers].filter((specifier) => specifier.startsWith("node:")),
    [],
  );
});
