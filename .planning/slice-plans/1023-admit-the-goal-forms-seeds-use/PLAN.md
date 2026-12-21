# Admit a story whose Goal is written in a form its seeds already use

**Identity:** SEED-010#admit-the-goal-forms-seeds-use

**Source:** [Admit a story whose Goal is written in a form its seeds already use](../../seeds/SEED-010-learn-from-execution-retrospectives.md#admit-the-goal-forms-seeds-use)

## Goal and scope

An agent that drafts a story in the form of its project's existing seeds gets
it admitted, or is told the exact form admission needs.

`readStoryPurpose` in
`Distribution/src/skills/dough-product-backlog/scripts/product-backlog-story-purpose.mjs`
is the one reader of a story's Goal. Admission
(`execution-admission-source.mjs`) and the Dashboard
(`dashboard/src/storyPurpose.ts`) both call it. It gains three forms beside
`**Goal:**`: `**Goal.**`, either label as a list item, and a `Goal` heading of
level 4 to 6 inside the story's section. The admission refusal for a missing
Goal names the form to write.

Excluded: guidance text, which keeps writing `**Goal:**`; rewriting existing
seeds; a seed-level `## Goal`; the installed copies under `.agents/` and
`.claude/`, which the next release update replaces.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| One change to the reader's patterns reads all four forms and still reports a story without a Goal as not recorded. | Scratch edit at `41b29a38b`, Node 24.21.0: `goalLine` accepting `(?:[-*] +)?\*\*Goal[:.]\*\*` or `#{4,6} +Goal`, `nextField` accepting the same list prefix and `[:.]`, `stopLine` stopping at headings of level 2 to 6, and continuation lines trimmed on both sides. `readStoryPurpose` over an anchored section returned “Show retry intervals.” for the period form followed by `**Scope.**`, both lines for a `#### Goal` paragraph followed by `#### Scope`, both lines for a `- **Goal.**` item with an indented second line followed by `- **Scope.**`, “Text” for `**Goal:** Text`, and `not-recorded` for `**Purpose:** Text`. Reverted. |
| No existing check depends on the three new forms being unread. | With the same scratch edit: `bash scripts/test.sh` over `product-backlog-story-purpose.test.mjs`, `product-backlog-home-reader.test.mjs`, `execution-admission-source.test.mjs` and `Distribution/tests/skills/dough-story-refinement/*.test.mjs` exited 0. The only test fixtures holding a new form on a path that reaches the reader are `dashboard/test-support/preparingJourney.ts` (`#### Goal`) and `preparation-assignment-test-fixtures.mjs`; `npm run --silent test:e2e -- e2e/sessions/session-attribution.spec.ts e2e/stories/backlog-preparing.spec.ts`, the two specs that use the first, passed (2 tests). Reverted. |
| The refusal text “has no recorded Goal” is asserted in one place. | `grep -rn "no recorded Goal" Distribution dashboard e2e scripts` at `41b29a38b`: the source line in `execution-admission-source.mjs` and the pattern `/has no recorded Goal/` in `execution-admission-source.test.mjs`, which a longer message still matches. |

## Ordered slices

### 1. The Goal is read in the forms seeds use

Type: Behavior
Status: done

Behavior: a story section records its Goal as `**Goal.** Text`, as a list item
`- **Goal.** Text` with an indented continuation, or under a `#### Goal`
heading with a paragraph below → `readStoryPurpose` reads it → the result is
`recorded` with that text, without the label, list marker or indentation, and
it ends before the next field in any of the same forms. `**Goal:**` reads as
today, and a section with `**Purpose:** Text` and no Goal stays `not-recorded`.
A draft whose Goal is `**Goal.** Text` is admitted.

Proof: rows in `product-backlog-story-purpose.test.mjs` for each form and its
boundary, sharing one section builder so each case body stays within the
ten-line limit, and one admitted draft with the period form in
`execution-admission-source.test.mjs`. Scratch discrimination check: restore
the old `goalLine`, observe the new rows and the admitted draft fail, then
revert.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/product-backlog-story-purpose.test.mjs Distribution/tests/skills/dough-execute-plan/execution-admission-source.test.mjs
```

Because the Dashboard reads through the same function and one of its fixtures
holds a `#### Goal`, also run:

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- e2e/sessions/session-attribution.spec.ts e2e/stories/backlog-preparing.spec.ts
```

Evidence: both commands passed, with the callers' refinement, admission and
source suites. With the old `goalLine` only the admitted draft and the six
new-form rows failed. Over this repository's seeds, 21 of 62 readings changed,
all from not recorded to recorded.

### 2. The refusal names the form to write

Type: Behavior
Status: done

Behavior: a drafted story has recorded preparation facts and no Goal in a form
the reader knows → admission → it is refused with “`<key>` has no recorded
Goal; write it as `**Goal:** <text>` in the story's section”.

Proof: the existing “a drafted story without a Goal” row in
`execution-admission-source.test.mjs` asserts the named form.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-admission-source.test.mjs
```

Evidence: the row failed on the old message, then the command passed, as did
the admission refusal, owned draft, execution source and own plan suites. No
refactor pass: one message string in a caller the slice 1 pass had traced.

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) when the
selector enables it for an edited test file. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Execution complete

Product advice: no change. Reviewed `00d3cb18f` and `2679bc4e7`: the one reader
serves admission and the Dashboard, and no recorded Goal in this repository
reads differently. No correction or process finding.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| `**Goal.**`, list-item and heading forms are read as the Goal | 1 | Reader rows; scratch discrimination check |
| `**Goal:**` reads as today; no Goal stays not recorded | 1 | Reader rows |
| A period-form draft is admitted | 1 | Admitted draft in the admission source test |
| The Dashboard still reads its heading-form fixture | 1 | The two e2e specs |
| The refusal names `**Goal:** <text>` | 2 | Refusal row |

## Current decisions

- Read the forms and name the form in the refusal. Reading removes the
  refusals ODF-480 records; the named form covers any spelling still unread.
- The evaluation in the seed is recorded at
  [ODF-480](../../../docs/maintainer/findings/ODF-480.md) at wrap-up, with the
  first release that contains the change.

## Plan review

Refinement was not needed: two slices, one reader file, one refusal line and
two test files. This review found no remaining slice-specific concern.
