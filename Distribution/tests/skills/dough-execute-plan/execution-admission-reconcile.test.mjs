// Reconciling an admitted story's drafted section and declared plan with
// fetched trunk, against the revision they were drafted from: only the
// selected section takes the draft, trunk's sibling sections keep trunk's
// text, other local edits stay local, and an edit trunk also made differently
// stops naming its path. The admission journeys in
// workspace-publication-admission*.test.mjs carry the result to trunk.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { storyA, storyB, storySeed } from "../../support/queued-repository.mjs";
import {
  sectionText,
  storySection,
  withFacts,
} from "./workspace-publication-admission-fixtures.mjs";
import {
  reconcilePlan,
  reconcileStory,
} from "../../../src/skills/dough-execute-plan/scripts/execution-admission-reconcile.mjs";

const seedA = storySeed(storyA, "Execute A.");
const refinedA = seedA.replace("Execute A.", "Execute A, as refined on trunk.");
const tidy = makeMe.aBacklogEntry
  .with({ identity: "SEED-B#tidy", href: "seeds/B.md#tidy", title: "Tidy B" })
  .please();
const sectionN = storySection("n", "SEED-A#n", "Story N", "Deliver N.");
const planPath = ".planning/slice-plans/N/PLAN.md";

test("an unlisted story already on trunk takes only its drafted section; trunk's siblings keep trunk's text", () => {
  const base = [
    storySeed(storyB, "Execute B."),
    storySection("tidy", tidy.identity, tidy.title, "Tidy the B wording."),
    storySection("after", "SEED-B#after", "After B", "Kept after."),
  ].join("\n");
  const trunk = base
    .replace("Execute B.", "Execute B, as refined on trunk.")
    .replace("Kept after.", "Kept after, as refined on trunk.");
  const draft = withFacts(
    base.replace("Execute B.", "Local sibling draft."),
    tidy.href,
    tidy.identity,
    "unselected",
  );
  assert.equal(
    reconcileStory({ base, trunk, draft, path: "seed" }, tidy.href),
    withFacts(trunk, tidy.href, tidy.identity, "unselected"),
  );
});

test("a new story drafted before an existing section is inserted before that section on trunk", () => {
  const anchorA = '<a id="a"></a>';
  const first = storySection("first", "SEED-A#first", "First", "Go first.");
  const draft = seedA.replace(anchorA, `${first}\n${anchorA}`);
  assert.equal(
    reconcileStory(
      { base: seedA, trunk: refinedA, draft, path: "seed" },
      "seeds/A.md#first",
    ),
    refinedA.replace(anchorA, `${sectionText(draft, "first", "a")}${anchorA}`),
  );
});

for (const { name, reconcile, path, refusal } of [
  {
    name: "a story section edited both on trunk and in the draft",
    reconcile: () =>
      reconcileStory(
        {
          base: `${seedA}\n${sectionN}`,
          trunk: `${seedA}\n${sectionN.replace("N.", "N on trunk.")}`,
          draft: `${seedA}\n${sectionN.replace("N.", "N locally.")}`,
          path: "seed",
        },
        "seeds/A.md#n",
      ),
    path: "seed",
    refusal: /has a story section also changed on fetched trunk/,
  },
  {
    name: "a new section drafted before a section trunk lacks",
    reconcile: () =>
      reconcileStory(
        {
          base: seedA,
          trunk: seedA,
          draft: `${seedA}\n${sectionN}\n${storySection("m", "SEED-A#m", "Story M", "Deliver M.")}`,
          path: "seed",
        },
        "seeds/A.md#n",
      ),
    path: "seed",
    refusal: /has no place for the new story section on trunk/,
  },
  {
    name: "a declared plan edited both on trunk and in the draft",
    reconcile: () =>
      reconcilePlan({
        base: "# Plan N\n\nExecute N.\n",
        trunk: "# Plan N\n\nExecute N on trunk.\n",
        draft: "# Plan N\n\nExecute N locally.\n",
        path: planPath,
      }),
    path: planPath,
    refusal: /was also changed on fetched trunk; both versions are preserved/,
  },
])
  test(`${name} stops for a human decision naming its path`, () => {
    assert.throws(reconcile, {
      status: "source-conflict",
      fields: { path },
      message: refusal,
    });
  });
