# Emphasize changed characters in review diffs

**Identity:** SEED-387#further-word-emphasis-follow-ups

**Source:** [Further word-emphasis follow-ups](../../seeds/SEED-387-deferred-syntax-styling-follow-ups.md#further-word-emphasis-follow-ups)

## Goal and scope

Let a developer reading the current story-review file diff spot the changed
part of a paired identifier or number. The existing unified lines, syntax
styling, copy text and line Follow up targets carry the finer marks.
Cross-block move detection and alternate layouts are separate candidates
retained in the [seed](../../seeds/SEED-387-deferred-syntax-styling-follow-ups.md#unqueued-follow-up-candidates).

## Outside-in proof

| Review input | Observable result | Owner |
| --- | --- | --- |
| A one-word line changes from `limit1` to `limit2`, or an embedded change from `featureOldFlag` to `featureNewFlag` | The hunk exposes `1` and `2`, or `Old` and `New`, as the changed text on their respective sides. | 2, printed-diff cases in `story-review-diff-word-emphasis.spec.ts` |
| `readBuffer` becomes `readBigBuffer` or the reverse | `Big` is marked only on the side where it exists. | 2, same printed-diff cases |
| A rewrap, ambiguous word pairing, unrelated rewrite or very large block | Word emphasis still follows rewrapped text, falls back to whole words for ambiguous replacements and stays at line-level for unrelated or oversized blocks. | 1 preserves the existing cases, 2 adds a pairing counterexample where the current cases leave a gap |
| The mounted diff shows `const limit = 20;` becoming `const limit = 25;` | Only `0` and `5` are marked as deletion and insertion, both before and after syntax tokens arrive. Underlines and contrast remain readable in both themes. Copying returns the full marked lines as plain text. | 2, `story-review-diff-word-emphasis-decoration.spec.ts`, `story-review-diff-token-readability.spec.ts`, `story-review-diff-late-styling.spec.ts` |
| The reviewer opens an existing line action or reveals context | Line numbers and Follow up still refer to the existing side and line. Revealed context carries no emphasis. | 1 and 2, mounted late-styling, context-expansion and decoration cases |

The logic cases feed printed hunks through `parsedUnifiedDiff` into the same
typed `DiffLine[]` contract used by Review and recover the marked text from
the returned ranges. The mounted cases use the owning `DiffLines` or styled
file diff, with the fixture's printed diff and optional side text. The plain
case supplies the component's unstyled token state. Styling, semantic marks,
selection and context expansion are observed through the real renderer.

## Current decisions

- Reuse the word-stream alignment in `diffWordEmphasis.ts`. It already
  identifies related blocks and maps changes back to the real lines.
  `diffLineCode.tsx` already composes arbitrary line offsets with both plain
  text and syntax tokens. Git diff generation and syntax tokenization each
  serve their existing contract. Keep comparison, meaning and rendering in
  their existing owners. [ADR 0002, direct domain mapping](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  [ADR 0008, Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
- Use the mounted and pure cases already in Review. Keep assertions at
  the production contract and wait on visible marks or token readiness.
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)

## Slices

### 1. Keep block alignment and line ranges separate

Type: Structure
Status: done

Extract the existing ordered word-stream matches and the gaps between them
at the alignment seam of `diffWordEmphasis.ts` (250 lines at preparation).
Keep one alignment and preserve its exact matches, tie handling, similarity
gate, changed whitespace, and conversion to line ranges. The next slice
needs corresponding unmatched runs to refine a single word pair. The
existing `emphasizedRangesByLine` entry point still serves
`StoryReviewDiffLines` and its pure Review spec.

Proof: run the local Review gate with baseline expectations. Check the
existing one-word replacement, wrapped lines, whitespace, rewrite fallback,
oversized block and mounted decoration/token readers. Apply the file-size
check to the touched code after this extraction and again in slice 2.

Learning: `dashboard/src/diffWordAlignment.ts` now owns the LCS, tie rule and
0.5 similarity gate. `wordAlignmentGaps(removed, added)` returns the ordered
`WordGap[]` of half-open word-index runs (one side may be empty), or `null`
when empty or too dissimilar. Slice 2's pair credit therefore moves the gate
after the gap walk inside that module. The Review gate passed 94 tests in 19
files unchanged after extraction and refactor.

### 2. Mark changed characters within a paired word

Type: Behavior
Status: done

Behavior: Given a printed file diff with a clearly paired changed word,
opening the diff marks the changed middle on each side that has one.
The paired word can be the entire line. Line markers, copy text, line
targets and syntax styling still carry the original lines.

Refine one-for-one word pairs within aligned gaps by trimming their common
prefix and suffix without overlap. Keep ambiguous gaps at word granularity.
Let a clear pair contribute partial similarity based on its shared edge
characters to the block's existing similarity decision, so a mostly
unchanged one-word line can qualify even without an exact word match.
Keep the existing rewrite rejection and large-block bound. Compare the
edges in linear time per pair and feed the resulting offsets through the
existing renderer.

Proof: add the source examples and ambiguous pairing case to the existing
range spec, and update the three mounted readers for the `20` to `25`
fixture in the proof table. Observe actual production ranges and the
rendered result in light and dark, including after styling arrives. Run
the local Review gate.

Learning: a one-for-one identifier gap carries `PairedEdges`. The common
suffix is trimmed before the prefix, so `read|Big|Buffer` settles on the word
boundary (prefix-first gives `igB`). Each pair credits
2·(prefix+suffix)/(both lengths) to the 0.5 gate, which puts `limit1`→`limit2`
at 0.83. `diffWordAlignment.ts` now owns the word and identifier patterns.
The Review gate passed 99 tests in 19 files. CI repair `e6cc65e66` split
production-ci-ledger-cleanup cases to one preview each. Trunk `692bff209`
then replaced those cases in process, so absorbing trunk took trunk's
version and dropped the repair.

## Decisive premises

Observed in the owned preparation checkout at `769106d87` on 2026-12-03,
Node 24.21.0 on Mac AC power. All scratch source edits were reverted.

| Consuming operation | Observation and result |
| --- | --- |
| Review resolves current block marks and supplies them to the rendered lines | `caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/review` passed 94 tests in 19 files. This reached both the parsed-hunk range reader and the mounted decoration, syntax, late styling, line menu and context readers. |
| A one-word hunk needs partial similarity to produce ranges | `node --input-type=module` ran `parsedUnifiedDiff` then `emphasizedRangesByLine` on `@@ -1 +1 @@` with `-limit1` and `+limit2`: both range sets were empty. With `const` and an unchanged assignment around the same edit, the range reader returned the full identifiers. The unrelated rewrite returned empty ranges. |
| The diff renderer and existing assertions consume sub-token ranges | `npm run --silent test:dashboard:frontend -- story-review-diff-word-emphasis-decoration.spec.ts story-review-diff-token-readability.spec.ts story-review-diff-late-styling.spec.ts` ran with the existing number fixture and temporary `0`/`5` expectations. Four tests rejected the full-token output. Supplying just the one-character offsets at the renderer's existing input made all seven tests pass, including selection text, theme contrast and late styling. This observed the rendering boundary. Slice 2 owns deriving those offsets from the compared text. |

## Local verification

```sh
npm run --silent lint -- --authored &&
  npm run --silent typecheck:dashboard &&
  npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/review
```

Run long macOS checks from a fully awake Mac on AC power under
`caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md). Apply the project's
test-entry selection before any test changes and follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Concern evidence

Slice-plan refinement was unnecessary. The extraction keeps current Review
behavior verifiable on its own and exposes the paired runs needed by the
next slice. The narrow-range probe observed the integration boundary in the
existing mounted Review setup. Review found no remaining slice-specific concern.

## Execution complete

Product advice: no change. Both slices deliver the story's examples and
bounds. Cross-block move detection and alternate layouts stay unqueued
candidates in the seed until a reviewer reports a need for them.
