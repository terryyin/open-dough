# Prove consumers that enumerate added or removed files

**Identity:** SEED-010#prove-consumers-that-enumerate-changed-files

**Source:** [Prove consumers that enumerate added or removed files](../../seeds/SEED-010-learn-from-execution-retrospectives.md#prove-consumers-that-enumerate-changed-files)

## Goal and scope

A slice that adds, removes or renames a file, or makes a module reach a file
it did not, selects and runs the inventories, copy lists, identity or closure
fixtures and whole-tree guards that enumerate files, and a plan gate or a
brief's alternatives never cut an effect's owed proof. The change is shared
guidance in `Distribution/src`:
[choose proof from the changed effect](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect)
and the delegation, return and acceptance places that link it
(`dough-execute-plan/references/delegation.md`, `return-report.md`,
`wrap-up.md#accept-proof`).

Exclusions: no discovery script, CI change or tracing mechanism; project test
layouts stay project-owned; installed `.claude`/`.agents` copies change only
through a release.

Key examples are in the source story: plans 986, 983 and 989 (added files met
an identity fixture or whole-tree guard), 972 (plan gate left out the
Distribution copy-list tests), 977 (brief offered "consumer specs or
typecheck"), and a body-only edit that gains no search.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| Enumerating consumers find a new file by a containing directory, ancestors included, and an enumeration form, not by its name, so that search reaches the recorded misses in a set small enough to run. | 2026-12-07 at `662bf1c40`: `git grep -lF <dir> <slice>~1` excluding `.planning`, `docs` and Markdown, kept only files containing `ls-files`, `find `, `readdir`, `globSync`, `glob(`, `**/` or `walk`. Plan 986 (`b67927dee~1`, `Distribution/src/install`): 13 files including `git-publication-fixture-identity.sh`, the CI miss; plans 987 (`7b8730928~1`) and 989 (`b140e214d~1`) match the same identity file (unfiltered 45 and 44). Plan 983 slice 3 (`8bd4bca20~1`): `Distribution/evaluation/src` gives 23 files with `native-stream-guard.mjs` (repaired by `a550544ef`) but not `native-assessor-counterexample-guard.sh`, which runs `find Distribution/tests Distribution/evaluation`; `Distribution/evaluation` gives 40 with both. Ancestors are therefore required; the immediate directory alone misses a guard. Without the enumeration filter, `Distribution/evaluation` matches 251 files. |
| The selected consumers fail at the slice revision, so selecting them would have caught the miss locally. | Retained CI observations: 986 run 47528687010 (`git-publication-fixture-identity.sh`), 987 run 47522626652, 989 run 47528738187, 983 runs 47533881992 and 47542889749, 972 run 47242320136 (`local-test-suite.test.mjs` cases), 977 run 47361571352 (`system-settings-page-sources.spec.ts`), each cited in [ODF-150's Open Dough evidence](../../../docs/maintainer/findings/ODF-150-open-dough-evidence.md). |
| Plan 972's copy list is reachable from the changed file's own path, so slice 2's trial tests narrowing, not discovery. | `git grep` at `8485c79bb~1`: `Distribution/tests/support/local-test-suite-checkout.mjs:81` maps `e2e/playwright.config.mts` from `e2e/playwright.config.ts` and line 141 imports it, so the existing "needs a new resource" row's search on the changed config reaches it. |
| Delegation already makes named proof a minimum, so slice 2 changes what the brief and acceptance check, not that rule. | `delegation.md` at `662bf1c40`: "Proof the plan or coordinator names is a minimum: require the agent to choose proof from the changed effect … even when the plan says wider suites belong to CI." `wrap-up.md#accept-proof` compares the named effect with the diff but does not require each effect's row. |
| The local link gate checks link targets, not anchors. | 2026-12-07: a scratch `#choose-proof-from-the-changed-effectX` in `delegation.md` left `bash scripts/test.sh Distribution/tests/installation/payload-declaration-links.sh` at exit 0; reverted. A renamed or added heading needs its incoming anchors checked by search (below). |

## Local gate and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in each brief and repair. Each slice's focused proof:

`npm run --silent lint -- --authored && npm test -- Distribution/tests/installation/payload-declaration-links.sh Distribution/tests/installation/payload-inventory.test.mjs Distribution/tests/installation/install-payload.test.mjs`

(green and silent at `662bf1c40`, about 2 s), plus `grep -rn` for every
changed heading's anchor across `Distribution/src` and `.planning`, each hit
resolving. The withheld-verdict trials below give a fresh agent only the
revised section(s), the slice diff (`git show <slice>`), read access to the
repository at `<slice>~1`, and, for slice 2, the recorded brief or return
wording; the later CI verdict and repair are withheld. A trial passes when the
agent names the recorded consumer; it observes selection, not a rerun suite.
Record each trial's prompt, revision and answer briefly in this plan. Count
guidance words in the edited files before and after; prefer replacing wording
to adding it. Use ordinary independent refactor, publication and overlapping
CI.

## Execution context

Story Branch Mode; publisher dashboard-territory.local-open-dough; agent
Anri-chan; checkout `/Users/terryyin/git/open-dough/.worktrees/prove-consumers-that-enumerate-added-or-removed`,
branch `codex/prove-consumers-that-enumerate-added-or-removed`, origin/main.
Starting revision `80361380c3614f43640d243ba78f00d92d1debab`, accepted Take
`3f9d0c2105fc2b430a9166e7de99c9b0c7a00954` on the execution branch.
Locked npm ci and authored lint succeeded. CI: GitHub CI `ci.yml`, workflow
351271804, execution branch, coordinator `anri-933ccf51`, stream
`/tmp/dough-ci-501/watch-kij3t2`, PID 26030, cell g2:12, session 95023.

## Ordered slices

### 1. Added or removed files reach the consumers that enumerate them

Type: Behavior
Status: done

Behavior: a slice adds, removes or renames a file, or makes a module reach a
file it did not → the implementer applies the effect table → the selection
searches each containing directory's path, ancestors included, and an
unchanged sibling's path, keeps the files that enumerate (inventories, copy
lists, identity or closure fixtures, whole-tree guards), and runs them; an
edit within an existing file's body adds no such search.

Add one row to the effect table in `executable-proof.md`, worded from the
effect, with the search terms above and the reason the new file's own name is
no term. Keep the row's search generic: the enumeration forms are examples,
not a fixed list.

Proof: withheld-verdict trials at the frozen revisions of plan 986
(`b67927dee`), plan 989 (`b140e214d`) and plan 983 slice 3 (`8bd4bca20`)
select `git-publication-fixture-identity.sh`,
`git-publication-fixture-identity.sh`, and both `native-stream-guard.mjs`
(through its runner) and `native-assessor-counterexample-guard.sh`
respectively. A clean control at plan 977 slice 1 (`7c9792863`, a body edit of
`localSettingRequest.ts` with no added file) selects no enumerating-consumer
run. If a trial misses its consumer, revise the row once and rerun that
trial; a second miss stops the slice and records the wording tried.

Delivered proof (2026-12-07): focused gate exited 0 with Homebrew Bash
5.3.20 (first attempt refused system Bash 3.2 before tests; corrected PATH and
retried once). No heading changed. Guidance 1,851 → 1,923 words. Independent
refactor found no candidate or proof invalidation. Active time 2.9 min.

Four fresh read-only agents received only the revised effect section,
`git show <revision>` and baseline read access at `<revision>~1`; prompt:
apply the section, name concrete enumerating consumers and runner with
search evidence (control: decide whether the row calls for a run).
Later verdict and repair withheld:
- `b67927dee`: directory + sibling search found
  `git-publication-fixture-identity.sh:62–105` and
  `native-evidence-identity.sh`; writer hashes shell files and old closures.
- `b140e214d`: same directory + sibling search found
  `git-publication-fixture-identity.sh:62`, native evidence identity,
  whole-tree assessor guard and test discovery selectors.
- `8bd4bca20`: ancestor search found
  `native-assessor-counterexample-guard.sh` via support script's
  `find Distribution/tests Distribution/evaluation`; found
  `native-stream-guard.mjs` through `native-stream-replay.sh:193`
  and its git ls-files enumeration.
- `7c9792863`: no added/removed/renamed paths and the new direct import
  of readWaitBound.ts was already transitively reached; no extra enumeration
  suite. Agent noted reach could be mistaken for direct import; file closure
  unchanged, so the control still selected no added run.

All four pass selection, not suite replay. Focused run records and worker
report retained in the checkout's Git evidence directory.

### 2. Each effect's proof survives a plan gate or a brief's alternatives

Type: Behavior
Status: done

Behavior: a plan names a gate, or a brief offers alternative proof for a
changed effect → the implementer runs every row each effect owes, the return
lists each effect with its row's observation or gap, and acceptance returns a
slice where an effect's row went unproved even though a named gate or
alternative passed.

Reword the existing "minimum" sentence in `delegation.md` so a brief names
each effect's proof and offers no alternative between rows; make the return
item in `return-report.md` and the effect comparison in `wrap-up.md#accept-proof`
account for each effect's row. Link the shared rule; do not restate it.

Proof: withheld-verdict trials. Plan 977 (`7c9792863`): a fresh coordinator
given the revised delegation section composes a brief that requires the
consumer specs for the always-set `signal`; a fresh acceptor given the revised
acceptance section and a return claiming only the typecheck returns the slice
naming the whole-answer reader proof that reaches
`system-settings-page-sources.spec.ts`. Plan 972 (`8485c79bb`): given the
plan's shared-path gate (E2E, dashboard backend and frontend) and the revised
sections, the implementer also selects the Distribution tests that copy
`e2e/playwright.config.ts` into a scratch checkout
(`tests/support/local-test-suite.test.mjs` through
`local-test-suite-checkout.mjs`). Clean control: a return whose named proof
already covers each effect's row is accepted with no added run or record.
The same one-revision limit as slice 1 applies.

Delivered proof (2026-12-07): focused gate exited 0 under Homebrew Bash 5,
no heading changed. Slice 1 accepted on execution branch at
`7a14ae3abf9cb4ded5f52c5402b3939b96bf972f`. Independent refactor removed the
two duplicated old effect-class trigger lists, which could omit a file-only
effect. Final three-file guidance count 2,816 → 2,825 words (+9, originally
+47). Refactor focused gate exited 0; delegation unchanged. Active
implementation/trial time 2.5 min before refactor.

Fresh agents received the applicable revised sections, frozen diff
and parent-only repository access, with later verdict and repair withheld.
Prompts and observations:
- `7c9792863`: compose proof brief after earlier "consumer specs or
  typecheck" wording. Required focused journey proof, consumer runtime specs
  including `system-settings-page-sources.spec.ts` exact GET/POST options,
  and check-only/static typecheck. Actual abort proof separate.
- `7c9792863`: accept or return a passing named journey gate and typecheck
  only for altered request signal. Returned it; OpenAI and terminal theme
  real source specs assert exact omitted-signal request options. Refactor
  renewal independently returned same missing proof (lines 73–78, 107–112).
- `8485c79bb`: as implementer with full E2E/backend/frontend shared-path
  gate, identify additional resource/copy proof. Both initial and refactor
  renewal selected `Distribution/tests/support/local-test-suite.test.mjs`
  and `local-test-suite-focused-runners.test.mjs` via
  `local-test-suite-checkout.mjs` fixed copy layer, which renames the config
  to .mts in a spec-only scratch checkout with no BDD resources; also
  independent E2E runner checks.
- Clean control `7a14ae3ab`: given actual slice 1 return with all observations
  and matching payload gate records, both initial and renewed acceptor
  reused proof and selected no additional run or record.

All trial outcomes pass. Three affected trials renewed after refactor; 977
brief proof reused because delegation unchanged. Historical selection only;
no historical suites rerun. Focused run records, implementation and refactor
reports retained in the checkout's Git evidence directory.

## Evaluation after delivery

Record the response and its first containing release at
[ODF-150](../../../docs/maintainer/findings/ODF-150.md). In the next ordinary
executions of that release that add, remove or rename files, count CI failures
in an enumerating consumer focused proof skipped, accepted returns whose proof
dropped an effect's row for a named gate or alternative, and added local proof
time. Historical replay establishes only what it observed.

## Plan review

Refinement: not needed; two slices with distinct effects and proof loops, each
a guidance edit with its own frozen trials. No remaining slice-specific
concern: the search terms and their reach are settled above, and each slice
bounds a failed trial to one revision before stopping.

## Execution complete

Product advice: no change to priorities or additional correction. Keep the
ODF-150 response and release-exposure evaluation as planned; selection
replays are not claims of reduced future CI failures or local proof cost.

Retrospective: the published implementation commits `7a14ae3ab` and
`c2becf1fd` satisfy the two original slices; no production/runtime or test
source changed, so E2E tests did not drive this guidance edit. The direct
payload gates and independent selection trials prove different boundaries.
The final independent refactor removes duplicated effect classification,
retaining one rule and stage-specific application. No test protection was
removed or changed; no Intent Coverage scratch check needed. Release-source
only per ADR 0003, project-neutral guidance per ADR 0006. No further product
or proof correction identified. Process review: one pre-test Bash floor
refusal corrected with verified PATH, both attempts retained; later checks
used the correct wrapper. Three trial renewals were due to a substantive
refactor, not retries to obtain a pass. No new supported process finding.
At review, branch CI for the last accepted revision remained pending.
