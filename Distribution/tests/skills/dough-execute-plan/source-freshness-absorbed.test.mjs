// The freshness command compares each record from the newest trunk revision
// the branch copy already contains: a branch that absorbed and committed
// trunk's first amendment of a record applies only trunk's later change to it.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  amendTrunk,
  commitTree,
  planOf,
  planPath,
  read,
  recordOf,
  run,
  seedOf,
  seedPath,
  slice,
  storySection,
  takenStoryBranch,
} from "./source-freshness-test-fixtures.mjs";

const reworded = "\n\nPromise two, reworded by the owner.";

// A branch that absorbed trunk's first amendment and committed it, then trunk
// amended the same record again.
async function absorbedThenAmended(t, first, second) {
  const fixture = await takenStoryBranch(t);
  const firstRevision = await amendTrunk(fixture, first);
  assert.equal((await run(fixture, "absorb", 0)).result, "amended");
  await commitTree(fixture.execution, {}, "absorb the first amendment");
  await amendTrunk(fixture, second, "second human amendment");
  return { fixture, firstRevision };
}

test("a trunk amendment that rewords an absorbed story promise applies from the absorbed revision", async (t) => {
  const { fixture, firstRevision } = await absorbedThenAmended(
    t,
    {
      [seedPath]: seedOf({
        story: storySection("\n\nPromise two from the owner."),
      }),
    },
    { [seedPath]: seedOf({ story: storySection(reworded) }) },
  );

  const report = await run(fixture, "check", 1);
  assert.equal(report.result, "amended");
  assert.equal(report.base, fixture.take);
  const story = recordOf(report, "story");
  assert.equal(story.state, "amended");
  assert.equal(story.from, firstRevision);
  assert.equal(story.application, storySection(reworded));
  assert.equal(recordOf(report, "plan").from, fixture.take);

  const absorbed = await run(fixture, "absorb", 0);
  assert.deepEqual(absorbed.written, [seedPath]);
  assert.equal(
    read(fixture, seedPath),
    seedOf({ story: storySection(reworded) }),
  );
  assert.equal((await run(fixture, "check", 0)).result, "unchanged");
});

test("a trunk change to an absorbed plan slice applies from the absorbed revision, keeping the branch's done slices", async (t) => {
  const { fixture, firstRevision } = await absorbedThenAmended(
    t,
    { [planPath]: planOf(slice(1, "A"), slice(2, "B"), slice(3, "C")) },
    {
      [planPath]: planOf(
        slice(1, "A"),
        slice(2, "B"),
        slice(3, "C", { behavior: "does C better." }),
      ),
    },
  );

  const report = await run(fixture, "check", 1);
  const plan = recordOf(report, "plan");
  assert.equal(plan.state, "amended");
  assert.equal(plan.from, firstRevision);
  const merged = planOf(
    slice(1, "A", { status: "done" }),
    slice(2, "B"),
    slice(3, "C", { behavior: "does C better." }),
  );
  assert.equal(plan.application, merged);

  const absorbed = await run(fixture, "absorb", 0);
  assert.deepEqual(absorbed.written, [planPath]);
  assert.equal(read(fixture, planPath), merged);
  assert.equal((await run(fixture, "check", 0)).result, "unchanged");
});
