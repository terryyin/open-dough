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
Status: done
Proof: Same real ledger/repository history contracts and every assertion;
retain independent workers for simultaneous spend, crash-before-send and
restart. Measure worker launches and elapsed over
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/support/ci-follow-up-ledger.test.mjs Distribution/tests/support/ci-follow-up-ledger-proof.test.mjs`.
Hypothesis: most of 39 process starts are incidental, likely 8–11 CI seconds
removable. No production behavior change.

### 2. Check lint file selection directly against real Git
Type: Structure
Status: done
Proof: Preserve production selector's path and ignore behavior, real staged
immutability and representative CLI dispatch, lint/format/typecheck results.
Replacement boundary is domain-owned selection module using real Git.
Measure `npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/support/{lint-authored,format-changed-files,pre-commit-lint-hook,pre-commit-typecheck-hook,lint-file-set,lint-whole-tree-orchestration}.test.mjs`.
Hypothesis: redundant tool orchestration removal saves 6–10 CI seconds;
retain end-to-end tool checks, investigate authored findings only if justified.

### 3. Arrange accepted closure setup without redundant managed delivery
Type: Structure
Status: done
Proof: Real accepted Git revision plus production mailbox registration
for tests concerned only with closure; keep installed deliver-to-finish,
session-record, observer process, failure, repair and receipt proof.
Before/after `npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/skills/dough-story-wrap-up/trunk-closure*.test.mjs Distribution/tests/skills/dough-story-wrap-up/closure-story-integration.test.mjs`.
Hypothesis: remove repeated managed delivery subprocesses for incidental setup,
not the actual closure action; measure at least 10% family gain.

### 4. Reuse captured admission baseline only for identical committed files
Type: Structure
Status: done
Proof: Existing candidate identity and manifest verdict cases; recompute
candidate on every compare, share only immutable capture identity keyed by
host and exact original revision; all cases own mutable files. Keep changed,
missing, malformed, added and removed provenance assertions. Compare
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/evaluation/tests/native-harness/native-admission-reuse.test.mjs`.
Hypothesis: remove repeated baseline hashing and derive the source layer from
the real full-checkout identity manifest plus runtime harness sources, instead
of copying broad dashboard and test trees. Reject if the narrowed candidate
cannot prove its manifest equals the full checkout or elapsed gain is inconclusive.

### 5. Batch published repository history construction
Type: Structure
Status: done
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

### 6. Register observed mailbox revisions without incidental CLI starts
Type: Structure
Status: done
Proof: Arrange a real mailbox through the production read and registration
entry points; preserve checkout/storage validation and exact accepted SHA.
Keep the dedicated installed registration receipt/argument test and live
observer workers. Measure
`npm run --silent lint -- --authored && node --test --test-concurrency=1 Distribution/tests/skills/dough-execute-plan/{ci-codex-delivery-acknowledgment,ci-mailbox-await,ci-mailbox-complete,ci-mailbox-completion-budget,ci-mailbox-completion-unavailable,ci-mailbox-denied-inspection,ci-target-branch-worktree}.test.mjs`.
Hypothesis: remove 22 setup CLI invocations whose wire boundary is not
the subject of the cases; keep only if corroborating case time improves.

## Current decisions

- Established isolated workspace, branch codex/use-the-test-optimization-skill-to-optimize-the,
  Trunk Mode, origin main, accepted base 1349ecb0e0a184335825080021e572ee6e8a8c38.
  Auto-land with launch landing context captured on preparation publication
  (63da5f2ef31b13e84ddb869d3a6282aaad5d4a69, accepted on main).
  Observer on workflow ci.yml (ID 351271804), coordinator seed480-optimize,
  directory /tmp/dough-ci-501/watch-C9Iunf, PID 36246, Codex cell g28:25,
  command stream session 43918. Later publications omit landing context.
- Scope from user and earlier profile prioritizes cases likely within slowest
  30%; no current exact ranking until requested profile evidence exists.
- Keep earlier candidate dispositions unless the experiments settle them.
- Independent experiment baselines use the exact runner command; measure
  before changing each family and do not attribute shared costs twice.

## Learnings

- Slice 1 (baseline revision 63da5f2ef, Node 24.21.0, serial runner,
  Bash 5/direct developer Git, AC/caffeinate, warm installed dependencies):
  before 5.07/6.12/5.94 s (load 4.65–6.19); after 1.08/1.07/1.06 s
  (load 6.29–6.83), 82% focused median reduction. Sum of case durations
  median 5.499→0.776 s. 37 worker starts became 6. All 9 cases passed
  three times, authored lint + typechecks and slice command passed.
  Actual separate workers remain for simultaneous spend, alias spend,
  crash-before-send + restarted spend and restart read after corruption.
  All other assertions use real ledger/history domain entry points and
  private per-case HOME. No production edits.
- Slice 4's manifest discovery on the source tree found 605 input hashes.
  The actual harness needs some non-manifest runtime sources (import
  closure tracer, shell helpers, evaluation cases); include those roots
  instead of guessing a static import set. Full original source layer
  ~3,076 files/13.1 MB; new layer 997/4.8 MB. The fixture checks real
  identity equality on each host and original committed revision; every
  compare still hashes the mutated candidate and runs its assessor.
  Before 23.16/21.86 s; after 13.22/10.40/10.40 s at equal or higher
  load; all ten cases passed. The first narrowed attempts failed on
  missing evaluation runtime sources; the final design includes them.
  Independent review confirms private candidates and independently proved
  identity discovery. Authored lint +
  `bash scripts/test.sh Distribution/evaluation/tests/native-harness/native-admission-reuse.test.mjs Distribution/evaluation/tests/native-harness/native-import-closure.test.mjs Distribution/evaluation/tests/native-harness/native-evidence-identity.sh`
  passed.
- Slice 2: serial Node 24.21.0, same normalized Git environment and
  selection, baseline 33.710/31.587 s, after 26.001/28.192 s, median
  32.649→27.097 s (17.0%); after start load 17.91/13.33 vs 4.45/7.53.
  All 43 cases passed twice; replacement selector and findings proofs
  passed before predecessor removal. Seven incidental lint runner CLI
  and two formatter starts removed; six npm/tsc typecheck pairs and 15
  tool invocations no longer repeat work. Existing tool-boundary
  substitute records 41 calls via lightweight shell, not Node. Isolated
  interleaving (7 cases each) old/new/old/new 4.611/3.285/4.397/3.326 s
  (median −26.6%); concurrency, arguments and actual failure joins
  remain. Real tool integration, authored/staged immutability, changed
  and whole-tree dispatch, type-aware diagnostics and typechecks
  survive. Slice command including authored lint passed. Independent
  disposable-clone proof: the retained passing authored CLI case fails
  on the committed non-fixable finding if authored mode selects all;
  the replacement deleted-shell case fails if both Git deletion query
  and missing-file guard are disabled. Both baseline/restored cases
  passed; faults never touched the owned checkout.
- Slice 3: serial runner baseline 65/65, 71.18 s, after 65/65, 57.42 s.
  Load and unchanged control variation make raw family delta inconclusive.
  Four alternating fresh real fixture A/B setup pairs give first
  publication median 274→54 ms (30→11 Git built-ins) and later
  observed publication 174.5→40 ms (26→8). 24 incidental CLI calls
  removed across 19 cases, ~4.4 s projected registration/setup savings
  and 446 fewer traced Git invocations. Two focused repeats of changed
  scenarios passed. Real finish, representative actual deliver/finish
  flows, recovery/reconciliation, owner and session evidence stay.
  Independent review verified the same production registration and
  session-evidence contracts. It tightened the setup with an explicit
  accepted SHA registration assertion.
- Slice 6: baseline 59/59 twice (19.66,23.81 s wall, load 14.56–18.07);
  after three consecutive 59/59 (18.54,16.63,16.39 s, load 10.45–14.54).
  Whole-family attribution uncertain under load. Alternating actual CLI
  vs direct registration on independent real mailboxes with identical
  22 SHAs: totals 1260→139 ms and 2001→159 ms (load 12.28–12.74);
  coverage records exactly equal. 22 incidental process starts removed,
  1.12–1.84 s measured registration-work saving. CLI receipt/argument
  proofs, mailbox checkout/storage validation and true observer workers
  retained; slice composed command passed.
- Slice 5: final focused serial proof passed 43/43 including three new
  history equivalence, ignore and absent abandoned-side object proofs.
  Original selection 40 cases, 33.07 s; final 27.12 s with extra cases
  and lower host load, so raw family elapsed not fully attributable.
  Traced Git built-ins 2,501→2,350, commits 83→55, pushes 75→50, pack-objects
  78→53 despite the added proof. Alternated four actual old/new
  fixture-builder pairs in one process with exact fixed commit maps:
  1 published revision + workspace 98.75→76.7 ms, 22→15 Git built-ins;
  4 revisions 196.35→59.2 ms, 43→9; 10 revisions 476.75→63.3 ms,
  97→9. New real bare-origin fast-import and independent local clone
  use existing revision rendering, mode rules and native identity parsing;
  ordinary path for index-rule, unreachable remote-object, collision,
  in-place/layer and snapshot-extension cases. Independent review led
  to explicit remote reachability fallback and absent-side proof. No
  product Git commands were substituted. Affected dashboard proof
  `npm run --silent lint -- --authored && npm run test:dashboard:backend -- --workers=1 authenticated-read-path-history.spec.ts story-review-published-taken.spec.ts published-session-combined-history-order.spec.ts ci-comparison-published-endpoints.spec.ts`
  passed 18/18 (4 files, 20.65 s). Initial incorrect Distribution-only
  environment suppressed dashboard's isolated HOME Git URL routing,
  evidenced by remote HTTPS child and 5 s timeout; repaired the proof
  environment (not timeouts or product behavior), then native wrapper
  passed.
- Case focus check using retained focused baseline outputs (not a
  new profile): at the historical plan 995 588 ms cutoff, lint 24/43
  in both runs, ledger 4–5/9, mailbox 10–15/59, native admission
  8–10/10 reported cases, closure 37/65, Git fixture selection 16/40
  (overlaps closure). The cutoff is historical mixed-scope; no claim
  that these are the exact current Node top 30%.

- Final ordinary Node gate: AC-powered awake macOS, Bash 5 first on PATH,
  `caffeinate -s -i env OPEN_DOUGH_TEST_GROUP=distribution-node npm run test`
  (ordinary four-job mode; standard file and case outcome reports).
  All 595 files and 2,662 reported cases passed, wall 277.26 s;
  file sums 1,086.2 s. This is an after-only ordinary verification,
  not a comparable whole-suite local before/after. Selective
  `npm run format`, authored lint/typechecks and diff check passed.

- Retrospective found three pure ledger forwarding wrappers against
  North Star. Replaced with production calls and explicit inputs, moved
  three retention cases intact into the existing proof file; independent
  review settled residue. Authored lint + slice 1 command passed 9/9 in
  1.027 s; no worker-count/protection change.

- CI run 48814730122 at 9e581f03d, E2E shard 5 failed the warning
  age (expected 2, observed 0 minutes). Reproduced deterministically by
  observing the early slow warning before advancing the paused clock;
  system-time change alone does not render or reannounce a slow phase.
  Repair holds real acceptance/session reads until server acceptedAt and
  slowSince are observed, advances clock, then releases in finally and
  asserts exactly one of any slow warning. Authored lint + `npm run
  test:e2e -- e2e/launches/responsive-session-recovery.spec.ts --workers=1`
  passed 2/2 three consecutive times; independent review retained exact
  warning, reload, progress, no recovery, and one launch. No timeout change.
- CI Node job at d7c4d2022 run 48815499107 passed 595 files, 2,659 passed
  cases + three other outcomes, 806.9 summed file seconds vs baseline
  777.8. Ledger 13.7→2.8s, lint family 52.8→41.4s, admission 14.3→11.8s;
  closure/mailbox raw sums were slightly higher. Independent static
  unchanged-import closure controls (86 files) 33.7→35.1s; raw timing
  varies, no demonstrated full-suite speedup. Retained paired local gains
  remain the attributable measurements.
- Independent targeted Intent Coverage at 9e581f03d: Caught. Bypassing
  importer reachability fallback actually leaked an abandoned object
  (bare cat-file -e status 0 vs 1); maintained absence assertion failed;
  baseline/restored pass and scratch removed. Git proof unchanged by
  subsequent ledger and browser repair. No new or stronger proof needed.

## Story obligations

## Execution complete

Product advice: No backlog reorder or new product correction. Preserve the
remaining live candidates. For the next exact percentile pass, use retained
individual Node case durations or explicitly authorize a full case profile;
the current CI evidence times files only. Focused improvements are measured,
but neither exact current percentile membership nor overall local elapsed
speedup has been established.

Implementation review: six optimization increments d6ebc72e7, 8268aeb62,
4a4b3a024, fc8e1bf96, 5d831b266, 9e581f03d, direct-ledger cleanup d7c4d2022,
and owned CI synchronization repair 15d73d9e5 are accepted on main. Independent
review, matching fault evidence, all ordinary local Node cases, representative
backend and three consecutive repaired browser runs support preservation.
Final CI run 48816869447 attempt 1, code 15d73d9e5bc5bbdaf2b85b7f25201c619706430c,
passed. Execution-complete 1b9dd0ba was path-excluded; inherited success with
confirmed observer shutdown, no unread actionable failures. Final source lead
reader confirms run identity and the same case-timing gap (2,662 untimed).
Node group: 595 files, 2,659 passed cases and 3 other, 748.0 summed CI file
seconds vs baseline 777.8; test step wall 190 vs 197 s (job wall 215 vs
233). Intermediate successful Node job was 806.9 summed seconds / 207 s step,
so the final observed -29.8 file-seconds and -7 s step are not a controlled
whole-suite elapsed claim. Baseline→final CI sums: ledger 13.7→3.0, lint
52.8→43.6, admission 14.3→10.6, closure 63.3→56.5, mailbox 22.1→21.0
seconds; selection adds three parity cases. Remaining leading files include
real formatter, lint, native comparison and closure gates; live candidates
record remaining shared setup/CLI costs. Stop this pass at measured focused
gains, not at a guessed percentile ranking.

Process review: DD-701 recurred on 48757089767 using the installed reader;
the verified source reader recovered the actual proof. DearDough.md is at
its 1,000-line ceiling and this recurrence adds no sufficiently higher-priority
learning to justify removing another record; log unchanged. Keep suite-specific
Git environment confined to its runner (the misconfigured dashboard check was
diagnosed and corrected). The scratch Intent Coverage proof caught the remote
object regression, and no further proof action is needed.
