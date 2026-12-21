// Recorded Goal as purpose from a canonical home; missing Goal is Not recorded.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "./makeMe.mjs";
import { renderStorySeed } from "./published-seed.mjs";
import { readStoryPurpose } from "../../src/skills/dough-product-backlog/scripts/product-backlog-story-purpose.mjs";

const seed = `---
id: SEED-075
---

# Seed

<a id="with-goal"></a>

### Story with a goal

**Identity:** SEED-075#with-goal

**Goal:** Deliver visible slice progress
without inventing completion.

**Scope:** Public cards and detail.

<a id="without-goal"></a>

### Story without a goal

**Identity:** SEED-075#without-goal

**Status:** Captured only.
`;

test("readStoryPurpose returns the recorded Goal and Not recorded when absent", () => {
  const recorded = readStoryPurpose(seed, "seeds/SEED-075.md#with-goal");
  assert.equal(recorded.status, "recorded");
  assert.equal(
    recorded.purpose,
    "Deliver visible slice progress\nwithout inventing completion.",
  );

  const missing = readStoryPurpose(seed, "seeds/SEED-075.md#without-goal");
  assert.equal(missing.status, "not-recorded");
});

// What is read from a story whose section holds `body`.
function purposeOf(body) {
  const identity = "SEED-075#retry";
  const story = makeMe.aBacklogEntry
    .with({ identity, title: "Retry", href: "seeds/SEED-075.md#retry" })
    .please();
  return readStoryPurpose(renderStorySeed(story, body), story.href);
}

for (const { form, body, purpose } of [
  {
    form: "a **Goal:** field up to a **Scope:** field",
    body: "**Goal:** Show retry intervals.\n**Scope:** The card.",
    purpose: "Show retry intervals.",
  },
  {
    form: "a **Goal.** field up to a **Scope.** field",
    body: "**Goal.** Show retry intervals.\n**Scope.** The card.",
    purpose: "Show retry intervals.",
  },
  {
    form: "a **Goal.** list item up to a **Scope.** item",
    body: "- **Goal.** The owner learns\n  the next retry.\n- **Scope.** The card.",
    purpose: "The owner learns\nthe next retry.",
  },
  {
    form: "a **Goal:** list item up to a **Scope:** item",
    body: "* **Goal:** The owner learns\n  the next retry.\n* **Scope:** The card.",
    purpose: "The owner learns\nthe next retry.",
  },
  ...["####", "#####", "######"].map((level) => ({
    form: `the paragraph under a ${level} Goal heading up to the next heading`,
    body: `${level} Goal\n\nThe owner learns\nthe next retry.\n${level} Scope\n\nThe card.`,
    purpose: "The owner learns\nthe next retry.",
  })),
])
  test(`the Goal is read from ${form}`, () => {
    assert.deepEqual(purposeOf(body), { status: "recorded", purpose });
  });

for (const { without, body } of [
  { without: "only a Purpose", body: "**Purpose:** Show retry intervals." },
  {
    without: "nothing under its Goal heading",
    body: "#### Goal\n\n#### Scope\n\nThe card.",
  },
])
  test(`a story with ${without} has no recorded Goal`, () => {
    assert.deepEqual(purposeOf(body), { status: "not-recorded" });
  });
