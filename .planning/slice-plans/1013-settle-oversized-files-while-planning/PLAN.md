# Settle oversized files while planning

**Identity:** SEED-010#settle-oversized-files-while-planning

**Source:** [Settle oversized files while planning](../../seeds/SEED-010-learn-from-execution-retrospectives.md#settle-oversized-files-while-planning)

## Goal and scope

Recording `ready` for a planned story refuses while the plan names a file over
the 250-line
[file-size check](../../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#file-size)
that has no entry in the plan. The refusal names each such file and its size.
The key examples are the story's. Its scope limits hold here: files the plan
does not name, named files within the limit, the plan file itself and growth
after the assessment stay with the refactor pass.

The check is part of the installed `record-state` command, so the response
reaches this project and its clients with the next release. Releasing is not
part of this plan.

## Current decisions

- **Where the check runs.** `recordPreparation` in
  `product-backlog-story-state-home.mjs` is the file-system boundary of
  `record-state`. It runs the check there when the request carries
  `--assessment ready` for a planned approach, before the home is written. A
  refusal is a `BacklogError` and leaves the home unchanged. The modules that
  the Dashboard imports in the browser stay free of file access. `not-ready`
  and unassessed recordings are never refused by this check.
- **One rule.** The files to settle are the named files over the limit, less
  the files entered under `## File sizes`. The check keeps one set of named
  files however each was named, and one refusal.
- **A named file** is an existing file that the plan text reaches in one of
  these ways: a Markdown link relative to the plan; a code span holding a path
  from the repository root; a code span holding a file name, or a file name
  without its extension, that matches exactly one tracked file. The last two
  need Git, so outside a Git work tree only links are measured. The plan file
  and the canonical home's own anchor are left out.
- **An entry** is a list item under the plan heading `## File sizes` that
  names the file in any of those ways. Its text is the planner's: the
  reorganization decision, or that no slice edits the file. The check reads
  only which files have entries.
- **The refusal** lists each file as `<path> (<lines> lines)`, says that
  nothing was written, and says in one sentence where an entry goes and its
  two forms, so an agent can act on it without reading guidance first.
- **New module.** The rule lives in
  `product-backlog-plan-file-sizes.mjs` beside the recorder: named files and
  entries are read from plan text by pure functions, and one function measures
  them in a checkout.

## Baseline

Measured on 2026-12-31 with a scratch prototype of the naming rule.

- Of the three executions on 0.3.125 in ODF-516, the rule reports two: Doughnut
  plan 119 at `1316c7a248` named `NoteRealmServiceTest` without its extension
  (269 lines), and Lizard plan 081 at `102e0fea` named `testLua.py` by file
  name alone (505 lines). Lizard plan 078 at `dd920476` did not name
  `lizard_languages/scala.py`, so that case stays with the refactor pass.
- Of the 30 most recent Open Dough plans as first written, 22 named a file
  over the limit: 32 files, of which 29 were an ADR, a seed or another plan
  that the plan only read (ADR 0008 at 265 lines in 17 plans). None was
  reached by file name or stem. Each such plan needs about one line stating
  that no slice edits the file.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| Every `ready` recording by an agent passes `recordPreparation`. | Read at `9079cedd5`: `record-state` calls `recordPreparation`; the only other caller of the pure `recordStoryState` is `execution-owned-admission.mjs`, which records `not-refined` with no assessment. |
| No maintained test records `ready` for a plan that names a file over the limit. | Unverified remainder. The scratch projects are temporary directories with short planted files, read in `product-backlog-fixture.mjs` and `story-state-fixture.mjs`. Slice 1 runs the two directories below after its change, and any failure there is a consumer to align under the failure policy. |
| The story-state modules the Dashboard imports must not gain file access. | `Distribution/tests/support/story-state-browser-import.test.mjs` exists for this. Slice 1 runs it. |
| Scratch backlog projects are not Git work trees. | Read at `9079cedd5`: `scratchProject` uses `mkdtempSync` and runs no `git init`. Slice 2 plants its own repository. |

## Ordered slices

### 1. Ready is refused while a linked oversized file has no entry

Type: Behavior
Status: done

Behavior: a planned story's plan links a 269-line file and has no
`## File sizes` entry for it → `record-state --assessment ready` → the command
exits non-zero, its message names the file and `269 lines`, and the home is
unchanged. With an entry for that file under `## File sizes`, the same command
records `ready`. A linked file of 250 lines, or 245 lines that a slice will
grow, is not reported. `--assessment not-ready` records as before with the
file unsettled.

Proof: a new test file,
`Distribution/tests/support/story-state-file-size-readiness.test.mjs`, drives
the real CLI through the existing `scratchProject`, `plantSeed`, `recordArgs`
and `readState`, planting the plan and the long file with `projectFile`. Add no
test support. Then run the two directories that record preparation, and the
browser import case.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/story-state-file-size-readiness.test.mjs
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/*.test.mjs Distribution/tests/skills/dough-story-refinement/*.test.mjs Distribution/tests/skills/dough-execute-plan/*.test.mjs
```

### 2. Files named by path, file name or stem are measured the same

Type: Behavior
Status: done

Behavior: in a Git work tree, a plan's proof table names `NoteRealmServiceTest`
in a code span, and exactly one tracked file,
`backend/src/test/NoteRealmServiceTest.java` of 269 lines, has that stem →
`record-state --assessment ready` → refused with that path and size. The same
holds for the code spans `NoteRealmServiceTest.java` and the full path. An
entry that names the file in any of these forms settles it. A code span that
matches two tracked files, or none, names no file.

Proof: Git cases in a separate test file, with a repository planted through the
existing Git fixtures under `Distribution/tests/support/`. Add no wrapper to
test support.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/story-state-file-size-readiness.test.mjs Distribution/tests/support/story-state-git-file-sizes.test.mjs
```

### 3. Planning guidance records entries where the check reads them

Type: Behavior
Status: done

Behavior: an agent following slice planning meets an oversized named file →
it writes the entry under `## File sizes` before the assessment, in the form
the check reads, and an agent reading the readiness criteria learns that
`ready` is refused without it.

Change
[decide cohesive reorganization](../../../Distribution/src/skills/dough-slice-planning/references/architectural-thinking.md#decide-cohesive-reorganization-for-already-oversized-expected-edits)
to place the recorded decision under `## File sizes`, to cover a named file
that no slice edits with its one-line statement, and to say that the recorder
measures the named files. In `record-preparation.md`, name the refusal among
what blocks `ready`, by link to that section. Follow
[author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md),
including its behavior review.

Proof: the behavior review's result, and the installation checks that read the
shipped guidance.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/installation/*.test.mjs Distribution/tests/installation/*.sh
```

Failures in every slice follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) to the
new test file.

## File sizes

- `.planning/seeds/SEED-010-learn-from-execution-retrospectives.md`: no slice
  edits it. It was 264 lines before this preparation. Wrap-up reduces this
  story's section there.
- `Distribution/src/skills/dough-product-backlog/references/record-preparation.md`
  (246 lines, within the limit): slice 3 adds at most two lines. If it needs
  more, move `## Execution and resume` to its own reference
  `record-during-execution.md` in slice 3 and retarget the links to its
  headings.

## North Star

[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
the cases drive the real command with existing fixtures and add nothing to
test support; the rule's pure functions take plan text.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| A named oversized file without an entry refuses `ready`, and the report names the file and its size | 1, 2 | Focused cases |
| A recorded split decision allows `ready` | 1 | Focused case |
| A file named only for reading is reported, and its statement allows `ready` | 1 | Focused case; the check does not tell the two entry forms apart |
| A named file within the limit is not reported | 1 | Focused case |
| A file named without path or extension is measured | 2 | Focused cases |
| Planners record entries in the form the check reads | 3 | Behavior review |
| Evaluation over the next five executions | Wrap-up | Recorded at ODF-516 with the first release that contains the check |

## Plan review

Refinement was not needed: three slices share one rule, and each has its own
proof. This review found no remaining slice-specific concern.

## Execution

Story Branch Mode, Tsukasa-chan, publisher `dashboard-territory.local-open-dough`.
Integration checkout `/Users/terryyin/git/open-dough` on `main`. Execution
checkout `/Users/terryyin/git/open-dough/.worktrees/settle-oversized-files-while-planning`
on `codex/settle-oversized-files-while-planning` started at
`4170bb26fb7eb32c80292e3722b8a38d371dcdfb`. Claim and initial branch
published as `d57cab80da6670c2401d8daa5fc4b0c15d107794` on origin/main and
the origin story branch. Claim CI unobserved.

GitHub Actions `ci.yml` (CI), Codex stream
`ci-watch-execution:terryyin/open-dough:codex/settle-oversized-files-while-planning:tsukasa-1013-18ecda83`
in the execution checkout, cell g2:13, session 83037, PID 65542,
`/tmp/dough-ci-501/watch-RMcEOk`.

Use Bash 5 for the proof commands. The runner requires files, so the globs
above select each directory's test files.

1. Six CLI cases passed, including a two-file refusal with unchanged seed
   bytes, both entry forms, boundary sizes, non-ready recordings and a
   canonical plan. All 494 consumer files and 33 installation checks passed.
   Independent refactoring shared the local two-file setup and the focused
   cases passed again.

   Published as `07a1f9e4a6218ed35ff267da427c45a626813642` on the origin
   story branch. CI exposed expired fixture dates. The isolated test clock
   repair `ed7e404b601fe6e823020c64bf09fb60cd532c69` on that branch passed
   2,635 backend tests with one opt-in replay skipped.
2. The separate `story-state-git-file-sizes.test.mjs` keeps both test files
   within 250 lines. After independent review all 83 cases in 19 files passed,
   covering every spelling, interchangeable entries, ambiguity, non-Git
   behavior, both custom backlog locations and Git errors.

   Published as `116168a239c5f9290a9bbdcb24226efc864d4b0a` on the origin story branch.
3. The planning walkthrough recorded a split for the 269-line test and a
   read-only entry for the 265-line ADR. A 245-line file needed no entry.
   Review clarified running from the repository root. Installation checks
   passed after that clarification.

## Story obligations

### G1. Resolve the repository root independently of the backlog
Reported: slice 1 — "Independent review found that taking the parent of the backlog directory can omit linked files for a nested --file or include outside files for a root backlog."
Story clause: "measures every existing repository file the plan names"
Disposition: proved by slice 2: story-state-file-size-readiness.test.mjs exercises nested and root-level --file through record-state.

### G2. Keep Git inventory errors visible
Reported: slice 2 — "Git command failure inside a worktree was untested and falls back to links only."
Story clause: "measures every existing repository file the plan names"
Disposition: proved by slice 2: story-state-git-file-sizes.test.mjs checks Git’s actual index error and unchanged home bytes.

## Execution complete

Product advice: No change. The real CLI cases and planning walkthrough cover
the examples without new test support. Delivery alone cannot show whether
refactor stops decrease. Evaluate the next five qualifying executions after
release at ODF-516.

Guidance published at `8eee081faf70b6e6fe234ec49f99b03a65fd018b` on the origin story branch.
