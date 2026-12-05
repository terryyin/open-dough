// How a supplier visit's judgment lands on the consumer home it was read
// from, once its supplier evidence is validated: the agreement must still be
// as read unless the judgment corrects it, and a repeat leaves the record as
// it was.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  judgedDependency,
  resolvedAgreement,
} from "../../src/skills/dough-product-backlog/scripts/product-backlog-dependency-resolution.mjs";
import { readStoryDependencies } from "../../src/skills/dough-product-backlog/scripts/product-backlog-story-dependencies.mjs";
import { makeMe } from "./makeMe.mjs";
import {
  queuedSeedWithDependencies,
  storyA as consumer,
  storyB as supplier,
} from "./queued-repository.mjs";

const third = makeMe.aBacklogEntry
  .with({ identity: "THIRD", href: "seeds/third.md", title: "Third" })
  .please();
const evidence = (revision, summary) => ({
  revision: revision.repeat(40),
  path: ".planning/seeds/B.md#b",
  summary,
});
const proposed = evidence("a", "Endpoint proof establishes the contract.");
const validated = evidence(
  "a",
  "Endpoint proof establishes the contract.\nAccepted integration: recorded.",
);
const correctedCondition =
  "The selected endpoint contract is completed and integrated.";
const waiting = makeMe.aSupplierAgreement
  .with({
    supplier,
    state: "waiting",
    condition: "The endpoint is integrated and this consumer consumes it.",
  })
  .please();
const satisfied = { ...waiting, state: "satisfied", resolution: proposed };
const correction = {
  ...satisfied,
  condition: correctedCondition,
  resolution: evidence("c", "The consumption clause is consumer scope."),
};

function consumerHome(...held) {
  return queuedSeedWithDependencies(consumer, [
    ...held,
    makeMe.aSupplierAgreement
      .with({ supplier: third, state: "waiting" })
      .please(),
  ]);
}

function resolve(source, dependency, overrides = {}) {
  return resolvedAgreement(source, {
    identity: consumer.identity,
    link: consumer.href,
    expectedBasis: readStoryDependencies(source, consumer.href).basis,
    dependency,
    resolution: dependency.resolution,
    correcting: false,
    ...overrides,
  });
}

test("a satisfied judgment records the validated evidence and keeps the other agreement", () => {
  const source = consumerHome(waiting);

  const { state } = resolve(source, satisfied, { resolution: validated });

  assert.deepEqual(state.dependencies[0], {
    ...waiting,
    state: "satisfied",
    resolution: validated,
  });
  assert.deepEqual(
    state.dependencies[1],
    readStoryDependencies(source, consumer.href).dependencies[1],
  );
  assert.deepEqual(
    state.blocking.map((entry) => entry.supplier.identity),
    [third.identity],
  );
});

test("a repeated satisfied judgment leaves the first record byte for byte", () => {
  const first = resolve(consumerHome(waiting), satisfied).source;

  const repeat = resolve(first, satisfied, {
    resolution: evidence("b", "A later visit's proof."),
  });

  assert.equal(repeat.source, first);
});

for (const [name, dependency, overrides, refusal] of [
  [
    "a stale read",
    satisfied,
    { expectedBasis: "stale" },
    /agreement changed since it was read/,
  ],
  [
    "an altered condition",
    { ...satisfied, condition: "An old condition" },
    {},
    /agreement changed since it was read/,
  ],
  [
    "an agreement the consumer does not hold",
    { ...satisfied, supplier: { identity: "ABSENT", href: supplier.href } },
    { correcting: true },
    /agreement changed since it was read/,
  ],
  [
    "a correction retargeting the supplier home",
    { ...correction, supplier: { ...supplier, href: "seeds/B-copy.md#b" } },
    { correcting: true },
    /cannot retarget/,
  ],
]) {
  test(`${name} is refused`, () => {
    assert.throws(
      () => resolve(consumerHome(waiting), dependency, overrides),
      refusal,
    );
  });
}

test("a correction replaces the condition and keeps the held evidence's locator", () => {
  const held = resolve(consumerHome(waiting), satisfied).source;

  const { state } = resolve(held, correction, { correcting: true });

  const [corrected] = state.dependencies;
  assert.equal(corrected.condition, correctedCondition);
  assert.equal(corrected.resolution.revision, proposed.revision);
  assert.equal(corrected.resolution.path, proposed.path);
  assert.equal(
    corrected.resolution.summary,
    `${proposed.summary}\nAgreement correction using ${correction.resolution.revision}:${correction.resolution.path}:\n${correction.resolution.summary}`,
  );
});

test("a correction of an agreement without evidence records the new evidence", () => {
  const { state } = resolve(consumerHome(waiting), correction, {
    correcting: true,
  });

  assert.equal(state.dependencies[0].state, "satisfied");
  assert.deepEqual(state.dependencies[0].resolution, correction.resolution);
});

test("a replayed correction leaves the corrected record byte for byte", () => {
  const corrected = resolve(consumerHome(waiting), correction, {
    correcting: true,
  }).source;

  assert.equal(
    resolve(corrected, correction, { correcting: true }).source,
    corrected,
  );
});

test("an unresolved outcome without supplier evidence is refused with its recovery", () => {
  assert.throws(
    () => judgedDependency(waiting, consumer.identity, false),
    /requires recoverable supplier outcome evidence.*resolution\.revision.*resolution\.path.*resolution\.summary.*--dependency-file.*accepted integration SHA with --accepted-revision/s,
  );
});

test("an agreement correction must be a satisfied judgment", () => {
  assert.throws(
    () =>
      judgedDependency(
        { ...correction, state: "waiting" },
        consumer.identity,
        true,
      ),
    /requires an evidenced satisfied condition judgment/,
  );
});
