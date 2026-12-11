# Speed up the slow Distribution Node cases

**Identity:** SEED-480#ad-hoc-work

**Source:** [Optimize Distribution Node tests](../../seeds/SEED-480-ad-hoc-work.md#ad-hoc-work)

## Goal and scope

Improve developer feedback by concentrating on the slowest 30% by case
count, not 30% of files or time. Remove unnecessary expensive setup,
subprocesses, and duplicate invocation while retaining real Git, tool,
durable-state, and installed-command integration where those boundaries
are the promises. No change to default timeouts, worker counts, retries,
test verdicts, CI scheduling, or shell/browser test selection.

Failures and flakes follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Evidence and method

- CI run 48757089767 attempt 1, successful at d724ee7fbb880fc5a88566387d747c24cc556eac
  (ancestor six commits before 1349ecb0e, no changed in-scope paths).
  The installed reader rejected the summary's path contract; the source
  reader confirmed the downloaded summary. The Node fragments report 594
  files (777.8 summed CI seconds), 2,656 passing and three other case outcomes,
  all 2,659 untimed. Selection: ci.yml invokes distribution-test-group.yml,
  Ubuntu 24.04, pinned Node, `OPEN_DOUGH_TEST_GROUP=distribution-node npm run test`,
  one job per online CPU. No exact current per-case ranking from CI.
- Plan 995's retained per-case profile (Dec 9, 4539a40ab, four local jobs)
  included 2,661 Node cases and 91 shell checks; the top 826 (30% of that
  combined run) had durations >=588 ms and consumed 92% of summed time.
  Its Node-heavy families include execute-plan (393 top cases), wrap-up,
  land and refinement (138), and lint/format (36). This is a historical
  lead, not a current exact Node percentile. A current profile requires
  explicit profiling authorization; asked during discovery.
- Rank removable costs by production boundary and repeated operation rather
  than file size. Current CI files: lint/format/hook 51.1 s; ledger 10.6 s;
  native admission reuse 14.3 s; wrap-up journeys ~57 s; execute-plan 354.8 s.
  Child processes dominated the prior profile (87% of observed process wall
  time had a child alive). Candidate record preserves earlier attempts.
- Keep an experiment if focused median elapsed falls >=10% or if it removes
  a material, independently counted repeated operation with corroborating
  improved focused timing. A family saving of at least one second in focus
  is worth keeping, with >=20 summed seconds of plausible savings across
  families; do not claim whole-suite elapsed savings from case sums.
  Compare repeated local commands with same selection, worker count, cache
  and load conditions; repeat noisy results or revert. Baseline before edits.
  Establish surviving behavior tests before narrowing, and keep real process
  boundaries for concurrency and recovery. Each test remains independently
  isolated. Use MakeMe for selected tests.
- Local gate: fully awake, AC-powered macOS, `caffeinate -s -i` for longer
  runs. Final ordinary gate: `caffeinate -s -i env OPEN_DOUGH_TEST_GROUP=distribution-node npm run test`,
  plus normal formatting, lint, types, and integrated CI.

## Ordered slices

### 1. Durable ledger without incidental worker launches
Type: Structure
Status: planned
Proof: Same real ledger/repository history contracts and every assertion;
retain independent workers for simultaneous spend, crash-before-send and
restart. Measure worker launches and elapsed over
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/support/ci-follow-up-ledger.test.mjs Distribution/tests/support/ci-follow-up-ledger-proof.test.mjs`.
Hypothesis: most of 39 process starts are incidental, likely 8–11 CI seconds
removable. No production behavior change.

### 2. Check lint file selection directly against real Git
Type: Structure
Status: planned
Proof: Preserve production selector's path and ignore behavior, real staged
immutability and representative CLI dispatch, lint/format/typecheck results.
Replacement boundary is domain-owned selection module using real Git.
Measure `npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/support/{lint-authored,format-changed-files,pre-commit-lint-hook,pre-commit-typecheck-hook,lint-file-set,lint-whole-tree-orchestration}.test.mjs`.
Hypothesis: redundant tool orchestration removal saves 6–10 CI seconds;
retain end-to-end tool checks, investigate authored findings only if justified.

### 3. Arrange accepted closure setup without redundant managed delivery
Type: Structure
Status: planned
Proof: Real accepted Git revision plus production mailbox registration
for tests concerned only with closure; keep installed deliver-to-finish,
session-record, observer process, failure, repair and receipt proof.
Before/after `npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/skills/dough-story-wrap-up/trunk-closure*.test.mjs Distribution/tests/skills/dough-story-wrap-up/closure-story-integration.test.mjs`.
Hypothesis: remove repeated managed delivery subprocesses for incidental setup,
not the actual closure action; measure at least 10% family gain.

### 4. Reuse captured admission baseline only for identical committed files
Type: Structure
Status: planned
Proof: Existing candidate identity and manifest verdict cases; recompute
candidate on every compare, share only immutable capture identity keyed by
host and exact original revision; all cases own mutable files. Keep changed,
missing, malformed, added and removed provenance assertions. Compare
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/evaluation/tests/native-harness/native-admission-reuse.test.mjs`.
Hypothesis: remove repeated baseline hashing, ~2–3 seconds. Reject if
revision/host do not establish capture identity or elapsed gain is inconclusive.

### 5. Batch published repository history construction
Type: Structure
Status: planned
Proof: Early bounded experiment with real Git bulk import or local bare clone
of declared published history, retaining actual graph, revision identity,
branch/ref/tag/mode authority, private workspace isolation, and native Git
product publication. No fake Git. Shared fixture consumers must pass;
registered snapshot extensions and in-place checkout cases retain original
path unless proven equivalent. Compare
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/support/repository-*.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-owner.test.mjs Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery-transport.test.mjs`.
Gate: reduced Git starts with >=10% focused gain; widen ordinary Node and
affected dashboard history consumers before publishing, otherwise reject.
Do not take a consequential product Git identity shortcut.

## Current decisions

- Established isolated workspace, branch codex/use-the-test-optimization-skill-to-optimize-the,
  Trunk Mode, origin main, accepted base 1349ecb0e0a184335825080021e572ee6e8a8c38.
  Auto-land with launch landing context on first publication.
- Scope from user and earlier profile prioritizes cases likely within slowest
  30%; no current exact ranking until requested profile evidence exists.
- Keep earlier candidate dispositions unless the experiments settle them.
- Independent experiment baselines use the exact runner command; measure
  before changing each family and do not attribute shared costs twice.

## Learnings

None yet.

## Story obligations

None.
