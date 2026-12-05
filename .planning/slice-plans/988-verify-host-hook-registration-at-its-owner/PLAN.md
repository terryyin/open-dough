# Verify host hook registration at its owner

**Identity:** SEED-464#verify-host-hook-registration-at-its-owner

**Source:** [Verify host hook registration at its owner](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-host-hook-registration-at-its-owner)

## Goal and scope

Give maintainers fast, specific feedback when a change to host hook
registration could clobber a client's host settings, adopt an edited managed
entry or leave Open Dough hooks unregistered. Export the hook owner's
preflight, status and apply as statically checked functions behind the
unchanged command line, prove each classification with Node cases on small
settings files, keep one ordering case per caller, and retire the
full-install shell variants each case replaces.

The fragments' contents, what the hooks do when a host runs them, the payload
installer's and update decision's own rules, and the full-payload journeys'
managed-hook assertions stay with their owners. No live-host acceptance.

## Current decisions

- **Owner functions, unchanged entry.** `open-dough-register-hooks.mjs`
  exports `preflightDestinations`, `preflight`, `status` and `apply`, each
  taking `{ targetRoot, sourceRoot }` and returning a named outcome: per-host
  `written` or `skipped`, `complete` or `repair`, or a refusal carrying the
  existing code and message. The command line keeps its usage, stdout lines,
  stderr messages and exit codes, and runs only when the module is the invoked
  script. Importing the module today runs the CLI and exits 1 with usage, so
  the guard is required. Use a real-path comparison like
  `Distribution/src/skills/dough-execute-plan/scripts/ci-direct-entry.mjs`,
  kept local to `Distribution/src/install/` rather than importing a skill's
  script; `import.meta.main` is unavailable on the Node 22.13 the engines
  range allows. `open-dough-register-hooks.sh` is unchanged.
- **Scoped static check.** The four hook modules and their test callers join
  the scoped no-emit `tsc` check that
  [plan 984](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md)
  slice 1 adds, with their 91 diagnostics cleared. If neither 984 nor
  [plan 981](../981-prove-saved-baseline-reuse-once/PLAN.md) has landed its
  check when slice 1 starts, slice 1 adds it under the same rule they
  follow (scoped, in the normal verification path), and they extend it.
- **Cases on real fragments.** Node cases under `Distribution/tests/installation/`
  build small settings files in a private target and pass the repository root
  as `sourceRoot`, so the shipped fragments are the input. Expected managed
  entries are read from the fragment files, not from the merge code. Apply
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  authoring; the existing `host-hook-scenarios.mjs` and
  `host-hook-settings.mjs` shapes are the starting point for a settings
  builder, per
  [North Star, "Make production code directly testable instead of growing test support"](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and ["Plain Vitest for unit tests; Playwright only for E2E"](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  (Distribution unit cases stay on its `node --test` runner).
- **Caller ordering stays public.** `install-all-tools.sh` keeps its
  current-malformed scenario: malformed Cursor settings beside a current
  payload refuse before any payload write. `update-skip-verified.sh` keeps one
  equal-version `apply` case restoring a missing Cursor entry without payload
  writes and one refusing a conflict with nothing written.
  [Plan 986](../986-verify-update-decisions-against-small-recorded-baselines/PLAN.md)
  moves that file's intact no-op case; whichever lands second rebases onto
  the other's edit.
- **ADRs.** The public entries keep their behavior under
  [ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md).
  Deterministic checks carry this change under
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
- Run `npm run --silent format` before committing and follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed in the preparation worktree at `69566995e` on macOS, Node 24.21.0,
load about 4. Scratch files were removed.

| Premise | Consuming operation and result |
| --- | --- |
| The hook command classifies a small target quickly. | `node Distribution/src/install/open-dough-register-hooks.mjs status <empty-target> .` printed `repair`; `apply` registered `.codex/hooks.json`, `.cursor/hooks.json` and `.claude/settings.json`; `status` then printed `complete`. The three calls took 0.12 s together. |
| Importing the module today runs its CLI. | `node --input-type=module -e 'await import("./Distribution/src/install/open-dough-register-hooks.mjs")'` printed the usage line and exited 1. |
| The compiler rejects the modules' current state. | `npx tsc --noEmit --allowJs --checkJs --module nodenext --moduleResolution nodenext --target es2023 --types node --skipLibCheck Distribution/src/install/open-dough-register-hook*.mjs` reported 91 errors. Plan 984 observed the same count at `cec6936a3`. |
| New Node cases in the installation directory run through the runner and fail on a failing assertion. | A scratch `Distribution/tests/installation/zz-scratch-route.test.mjs` asserting `1 === 2` run by `env -u NO_COLOR -u FORCE_COLOR bash scripts/test.sh <file>` exited 1 with `ERR_ASSERTION`; `Distribution/tests/node-test-files` globs `Distribution/tests/*/*.test.mjs`. |
| The classifications live only in the hook modules. | Preflight, status and apply all pass through `planAll`, which calls `isSafePath`, `readJsonFile` and `mergeDocument` for each host and refuses on the first error before `apply` writes. The shell wrappers forward mode, target and source unchanged. |

## Execution context

- Story Branch Mode; established owned checkout
  `/Users/terryyin/git/open-dough/.worktrees/verify-host-hook-registration-at-its-owner`,
  branch `codex/verify-host-hook-registration-at-its-owner`, remote `origin`,
  integration target `main`. Publisher `dashboard-territory.local-open-dough`,
  agent Maria-chan. Starting revision `2986227cba25d772d820d944c289662ee4df8ae9`.
- Accepted start `e1f33da0369689e0e0d337602f5dbf28d375e986` (origin/main and
  execution branch); locked `npm ci` and authored lint passed here.
- GitHub Actions `ci.yml` (CI, 351271804), observing the execution branch.
  Codex coordinator `maria-chan-988`, cell `g114:7`, session `47417`,
  mailbox `/tmp/dough-ci-501/watch-vjZDLI`, PID 22129; claim CI unobserved.
- Replanning: no expansion beyond existing planning authority.
- Slice 1 accepted on execution branch: `f8baf50e24601f2089e3c25375c5e981807e26b2`;
  the managed delivery attached the same observer.
- Slice 2 accepted on execution branch: `d7f6374e8d9458b867866052f7c777a684b603e6`;
  observation reused.

## Ordered slices

### 1. Check the hook owner's contract statically

Type: Structure
Status: done

Export preflight of destinations, preflight, status and apply from
`open-dough-register-hooks.mjs` with checked inputs and named outcomes, guard
the CLI, and clear the four modules' diagnostics under the scoped check. The
command line, its output and exit codes stay. This enables slice 2, whose
cases import those functions.

Proof: existing behavior stays green through the hook shell journeys. Pass a
wrong argument shape and return an unknown outcome in a scratch edit, observe
both diagnostics, restore and rerun.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/installation/install-ci-host-hooks.sh \
  Distribution/tests/installation/install-retires-ci-background-hook.sh \
  Distribution/tests/installation/update-skip-verified.sh
```

Then run the scoped typecheck.

**Accepted slice 1 proof.** The four exported operations use checked roots and a
named refusal or successful outcome; apply reports each host. Local plan and
value modules keep ownership in the installer. `Distribution/tsconfig.json`
checks all hook modules and the upcoming `register-host-hooks.test.mjs`;
`npm run typecheck:distribution` runs in the CI lint job. No supplier's
check had landed at the pinned freshness revision `5709c60a3`. Three named
shell journeys and the scoped check passed before and after independent
refactoring (unified refusal contract). The scratch invalid targetRoot and
unknown apply outcome each produced TS2322, then restored proof passed.
Import was silent; aliased script invocation and exact usage/exit passed.
CI lint-job and shipped-script-import checks passed. Evidence in checkout Git
path `open-dough/evidence`: `slice-1-return.md`, `slice-1-*.log.run.json`,
`refactor1-proof.log.run.json`. No host was launched.

### 2. Register and repair managed entries beside client handlers

Type: Behavior
Status: done

Given an empty target, settings with unrelated handlers and matcher siblings,
compact reordered managed entries, an exact manual registration, a missing
Cursor entry or file, a similarly named unmanaged script, or the former Claude
wake Stop entry unchanged or edited, `status` reports `repair` or `complete`
and `apply` writes only the hosts that change: managed entries appear once,
unrelated handlers stay, the unchanged former wake entry goes and the edited
one stays.

Proof: Node cases call the exported functions and compare settings bytes and
mtimes. Skip the retired-entry removal and make the merge duplicate an
adopted entry in scratch edits; observe the matching cases fail. Then retire
`install-retires-ci-background-hook.sh`, the repeat-install hook repair and
final no-op part of the entry-context loop in `install-all-tools.sh`, the
similarly-named and adoption scenarios of `install-ci-host-hooks.sh`, and the
semantic no-op and missing-file cases of `update-skip-verified.sh`.

**Accepted slice 2 proof.** Ten checked owner cases in
`Distribution/tests/installation/register-host-hooks.test.mjs` proved the
named status/apply outcomes, full parsed documents from independent fragment
and client facts, unchanged raw bytes and backdated mtimes. All ten passed,
median 7.837 ms, p95/max 26.969 ms, file 163.141 ms (~42.619 ms startup and
reporting). Scratch faults distinguished retired unchanged/edited wake,
adopted entry duplication, missing managed append/file creation, similar
script prefixes, skipped-settings rewrite and lost client entries. All were
restored; no production change. Eleven caller invocations retired:
two former-wake, three repeat repair/no-op, four adoption/repeat and similar
prefix, two semantic no-op/missing-file. Focused five-file runner and scoped
typecheck passed before and after independent refactor consolidating test-side
fragment/path readers and explicit case arrangements. See
`open-dough/evidence/slice-2-return.md` (retirement map, commands and records)
and `refactor2-return.md`. No named sibling landed by pinned trunk
`209c8dd21`.

### 3. Refuse unsafe or conflicting settings with nothing written

Type: Behavior
Status: done

Given malformed JSON, a non-object `hooks`, an edited managed timeout, a
managed command with local arguments after a space, tab or shell separator, a
duplicate managed entry, a managed Claude handler under a narrower matcher, a
symlinked or dangling settings file or a dangling settings parent, preflight,
status and apply refuse with the named code and no host's settings change,
even where another host was mergeable; an unsafe destination leaves the
outside target unchanged.

Proof: Node cases snapshot the private target and outside directory before
and after each call. Discriminate incorrect named refusal classifications in
a scratch edit while leaving the protective guards and no-write path intact;
observe the matching cases fail. Then retire
`install-ci-host-hooks.sh` and the malformed, current-conflict and unsafe
scenarios of `install-all-tools.sh`, keeping its current-malformed scenario
and the two equal-version `apply` cases of `update-skip-verified.sh` named in
Current decisions. Remove test helpers left without callers.

**Accepted slice 3 proof.** Seventeen checked refusal cases (plus ten positive
cases) in the two owner files exercise the real exported functions. Exact
named codes and reason/path messages, no host outcomes for a refused apply,
and full lstat snapshots (bytes, backdated mtimes, links, directories, private
outside) around each operation prove the classifications and no writes.
The scratch test was deliberately limited to wrong returned refusal codes,
not removing protections; all seventeen refusal assertions failed while
guards and no-write behavior stayed intact. The literal safeguard-removal
experiment was not performed. Restored source byte-for-byte; all cases passed.
This retained the promised normal-operation observations without enabling a
weakened guard. Retired 21 dedicated invocations plus one setup install; all
32 dedicated retired invocations across slices 2–3 have named successors in
`open-dough/evidence/slice-2-return.md` and `slice-3-return.md`. The three
caller ordering variants and intact update no-op remain; full-payload hook
assertions stay. Shared helper cleanup and independent refactor (pure
snapshots versus explicit backdate, shared private fixture setup) passed
focused runner and typecheck; see `refactor3-return.md`.

**Sibling reconciliation.** Installer story 984 landed at `44bcf4a9d`,
closure `207fbb99b`, pinned trunk `95aa61cb`. Absorbed its historical
links, reconciled the shared typecheck (one CI step/script, union of scoped
files and hook includes), MakeMe providers and all-tools shell deletions.
Its installer preflights hook settings before executing planned payload
writes. Branch merge `7bafdb302` retains both previously delivered slices
and incoming sibling proof; the combined eight-file focused runner
(including three new sibling owner files) plus scoped tsc passed. At final freshness revision `245d8a22c`, baseline sibling 981 also
landed. Its separate evaluation tsconfig and extension of the shared npm
command/check-only hook do not affect hook files, the installer tests, or the
merged installation tsconfig; preserve that extension during trunk closure. `sibling-reconciled-retry.log/.exit` retain proof.

## Verification and measurement

Use the [shared timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).

**Measured before slice 2** (AC Mac, Node 24.21, Bash 5, four jobs, 1-minute
load 7.26 at launch; unrelated worktree checks competing): four files passed
on `f8baf50e` with 23.185 s elapsed. The per-file local total was 60.2 s:
`install-all-tools.sh` 23.1, `update-skip-verified.sh` 19.8,
`install-ci-host-hooks.sh` 14.3, `install-retires-ci-background-hook.sh` 3.0.
Count before conversion: 21 hook invocations in install-ci-host-hooks
(including two force duplicates), two retired-wake scenarios, seven separate
hook repair/refusal/no-op variants in install-all-tools (excluding full-payload
journeys), five hook-specific update-skip variants plus one intact no-op.
Hosted run 47464691067 baseline files: 27.4, 22.6, 16.0, 2.6 s respectively
(68.6 s summed). No E2E time added. Retained timing evidence:
`open-dough/evidence/family-before.*`, `main-47464691067/test-times-*/test-times.txt`.


**Measured after slice 3** (same runner, four jobs, AC Mac, 1-minute
load 5.18; final integrated candidate includes landed installer sibling):
four files passed, 19.749 s elapsed, 37.5 summed file seconds, versus
23.185 s and 60.2 s before. `install-all-tools.sh` 19.6 s,
`update-skip-verified.sh` 17.6 s, positive Node file 0.1 s, refusal Node
file 0.2 s. 27 case outcomes passed. Direct final Node spec runs:
median 9.887 ms, p95 36.544 ms, max 62.252 ms, 0 over 100 ms;
positive file 267.645 ms (67.519 ms summed cases, 200.127 ms unallocated
startup/reporting), refusal file 455.795 ms (359.242 ms cases, 96.552 ms
startup/reporting). No E2E added. The 37.7% reduction in summed family time
and 14.8% elapsed reduction describe the combined candidate; the sibling's
concurrent payload optimization and varying load prevent attributing all
savings to this story alone. Hosted branch implementation run 47524944319 (attempt 1,
`475a92943`) passed; retained file timings: update-skip-verified 10.3 s,
install-all-tools 9.7 s, each Node owner file 0.2 s. Total 20.4 s versus
68.6 s in run 47464691067 (70.3% lower, including sibling contribution).
The full test run passed; no new E2E was added.
Evidence `family-after.*` and `family-after-*-direct.log`.

Before slice 2, time `install-ci-host-hooks.sh`,
`install-retires-ci-background-hook.sh`, `install-all-tools.sh` and
`update-skip-verified.sh` under one runner and worker count, and count their
hook scenarios. After slice 3, repeat under comparable load and report Node
case count, median, p95, maximum, cases over 100 ms with what each pays for,
file startup and full family elapsed. Compare retained CI file totals with
[run 47464691067](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts)
and report a missing hosted sample as pending.

Focused proof for slices 2 and 3, with Bash 5 on `PATH`:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/installation/<new hook case file> \
  Distribution/tests/installation/install-all-tools.sh \
  Distribution/tests/installation/update-skip-verified.sh \
  Distribution/tests/installation/install-preserves-open-dough-json.sh
```

Add the scoped typecheck. `install-preserves-open-dough-json.sh` still uses
the host-hook helpers until plan 986 retires it. Before the last commit, run
`Distribution/tests/installation` once on AC power under `caffeinate -s -i`,
because the helpers are shared across it.

**Final local gate passed**, on AC under `caffeinate -s -i`, Bash 5, four
workers. The runner accepts named files, not a directory argument, so
`OPEN_DOUGH_TEST_DIR=Distribution/tests/installation bash scripts/test.sh`
selected 23 shell files; all passed (244.845 s with two unrelated worktrees
running checks, load rising to 24, no failing cases). Followed by the
explicit six `Distribution/tests/installation/*.test.mjs` files because
the directory override does not discover Node cases: all 6 files / 84
cases passed (0.669 s). Authored lint and scoped tsc passed at each gate.
Evidence `installation-final-retry.*` and `installation-final-node.*`.

## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| A wrong argument or result shape fails the static check | Slice 1 |
| Missing entries are restored, unrelated handlers kept, current settings left unwritten | Slice 2 |
| A retired entry is removed only when unedited | Slice 2 |
| Malformed, edited, duplicate, narrower-matcher and unsafe settings refuse with nothing written | Slice 3 |
| The installer refuses a hook conflict before any payload write | Slice 3, kept `install-all-tools.sh` scenario |
| Equal-version update repairs without payload writes and refuses a conflict | Slice 3, kept `update-skip-verified.sh` cases |
| Each retired variant has a surviving case that failed under a deliberate fault | Slices 2 and 3 |
| Family timing meets the shared criteria | Verification and measurement, after slice 3 |

## Concern evidence

Slice-plan refinement was not needed: the story was split from the installer
family before refinement, and the three slices each own one change with its
own proof. This review identified no remaining slice-specific concern.

## Execution complete

Product advice: no change to queue priorities. The checked registration
operation and 27 private-file cases now own the hook classifications,
while the retained caller checks exercise ordering with real installation.
The remaining installation family stories and the later one-job timing
screen should stay in their existing order: the measured local family gain
is useful but confounded by the landed installer sibling and does not prove
the entire Distribution suite can meet its deadline.

Review: the attributable implementation increments are `f8baf50e2`,
`d7f6374e8`, and `475a92943` plus the integration-only reconciliation
`7bafdb302` (not the incoming sibling's product change). The contract,
boundaries, checked callers and retained real journeys agree with ADR 0004,
ADR 0005 and the North Star's direct-testability direction. No E2E test
drove this work; no new E2E needed for owner-local deterministic behavior.
No supported product correction or refactor residue requiring a follow-up
was found. Branch CI validated `475a92943` in run 47524944319. The review-only
`038085546169ff3d0430e65b2798bb8da3186639` was excluded by the published
path filter; original observer timed out (confirmed shutdown), recovery
using the updated inherited-evidence runtime succeeded on that exact
excluded revision with source `475a92943`, attempt 1, confirmed shutdown.
Hosted timing evidence recorded above. Intent Coverage at `038085546`: Caught (benign unrelated Claude matcher
sibling omission, independent witness plus maintained comparison; baseline,
fault and restored observations; scratch retired). No follow-up needed.
Deferred process review completed: DD-684 recurrence from the old live
observer and managed new-runtime recovery; retained in DearDough.md.
The plan's timing sample and full local gate selected every intended case
after correcting the runner directory invocation. No product advice change.
