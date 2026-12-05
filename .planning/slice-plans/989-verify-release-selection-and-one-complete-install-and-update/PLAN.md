# Verify release selection and one complete install and update

**Identity:** SEED-464#verify-release-selection-and-one-complete-update

**Source:** [Verify release selection and one complete install and update](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-release-selection-and-one-complete-update)

## Goal and scope

Give maintainers fast, specific feedback when an updater change could select
the wrong release, fall back past an invalid one or run unpinned code, and
keep one real journey proving the complete shipped payload installs and
updates. Choosing a release from a tag listing becomes a statically checked
operation behind the unchanged `resolve-url` and `apply`; Git-dependent
selection and pinning cases move to small real tagged sources; one
Distribution E2E replaces the full-payload shell journeys.

The installer's per-root decisions, update decisions, payload changes and
hook classification stay with their stories. The selection rule, pinning and
the public guide's install sequence do not change. No live-host acceptance.

This story waits on
[SEED-464#verify-installation-at-the-payload-boundary](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary)
(recorded in the seed). Before slice 1, read
[plan 984](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md)'s
delivered module, small-release builder and scoped check, and whether
[plan 986](https://github.com/terryyin/open-dough/blob/3a470ff766a8b4a0edfce527d4a495b172eb00ca/.planning/slice-plans/986-verify-update-decisions-against-small-recorded-baselines/PLAN.md)
or [plan 988](https://github.com/terryyin/open-dough/blob/8b809b41b4bb69ab1aefa99301086ca4e33166f2/.planning/slice-plans/988-verify-host-hook-registration-at-its-owner/PLAN.md) has
landed, and adjust names here to match.

## Current decisions

- **Checked selection, unchanged entries.** A module in
  `Distribution/src/install/` exports the version ordering and a selection
  that takes the parsed `ls-remote` tag listing (name and object per ref,
  peeled entries included) and returns the selected tag, its tagged commit,
  version and previous release, or a refusal carrying today's message.
  `list_release_tags` keeps `git ls-remote`; `resolve_release_window` hands
  it the listing and prints today's tab-separated line, so `resolve-url`,
  `apply`, `require_pinned_checkout` and the public guide's sequence keep
  their output, messages and exit codes. The module joins plan 984's scoped
  no-emit `tsc` check with its test callers.
- **Version ordering has one owner.** Shell `compare_versions` delegates to
  the module's ordering, so its remaining callers (`apply`, baseline window
  and leftovers) and the selection share one rule. If plan 986 has already
  given the update decision an ordering, reuse it rather than adding a
  second. Keep the adapter runnable under macOS system Bash 3.2.
- **Small tagged sources.** Git cases tag plan 984's small-release builder
  output in a real repository through the existing repository builder,
  reusing the step plan 986 slice 4 describes if it has landed, rather than
  a second release model. Annotated tags are the default, so peeled commits
  stay exercised. The shared full-payload `latest` source keeps its other
  consumers.
- **One E2E on the complete payload.** A spec under `e2e/distribution/`
  builds a two-release tagged source with `release-source.mjs` (each release
  the working tree's shipped payload with its marker), installs the older
  through its tagged `install.sh` into a target with empty host settings,
  unrelated skills and a committed Git baseline, then runs the working
  tree's `open-dough-release.sh apply` without `--url`. Expected files come
  from the shipped tree and the internal skills from the source checkout,
  not from the installer's inventory. Hook completeness is read through
  `open-dough-register-hooks.mjs status`.
- **Retirement follows landed owners.** Slice 4 retires an
  `install-all-tools.sh` scenario only when its successor is on trunk:
  plan 984's install cases (scenarios 4 and 9, the sibling-edit refusal and
  forced recovery, the unsafe collisions) and plan 988's hook cases. A
  scenario still owned by an unlanded sibling stays for that sibling to
  retire, and the file goes with the last one. Plan 988 keeps the
  current-malformed ordering scenario; this story moves it to a small-release
  `install.sh` case. [Plan 987](https://github.com/terryyin/open-dough/blob/6cc737c33a7f56da68178081450a13c6fb5c30f0/.planning/slice-plans/987-verify-payload-changes-between-small-historical-releases/PLAN.md)
  runs `pin-apply-refuses-checkout-drift.sh` and `install-public-payload.sh`;
  whichever lands second rebases onto the other's edit.
- **North Star.** Follow
  ["Make production code directly testable instead of growing test support"](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  selection cases call the production module; test support gains only
  builder steps, and helpers left without callers (such as
  `assert-public-payload-install.sh`) go. Apply
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  authoring cases. Unit cases stay on the Distribution Node runner and the
  journey is the only Playwright work, per
  ["Plain Vitest for unit tests; Playwright only for E2E"](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e),
  applying [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
  selection for the spec.
- **ADRs.** Selection and pinning keep
  [ADR 0003](../../../docs/adrs/0003-tagged-release-versioning-accepted.md)
  and [ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md).
  Deterministic checks carry this change under
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
- Run `npm run --silent format` before committing and follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Keep the default test timeout; override it only inside the E2E case if
  essential, as AGENTS.md requires.

## Decisive premises

Observed in the preparation worktree at `5709c60a3` on macOS, Node 24.21.0,
load about 12. Scratch sources lived under the job's temporary directory;
the scratch spec was removed.

| Premise | Consuming operation and result |
| --- | --- |
| Selection and install need no full payload. | A source of `install.sh`, `Distribution/src/install/`, `dough-update`, `VERSION` and a dated `CHANGELOG.md`, with annotated tags v0.1.1 (June 2026), v0.1.2 (September 2026), v0.1.10 (2020) and an untagged head at 0.9.9: `open-dough-release.sh resolve-url` printed `v0.1.10`, the commit `rev-parse 'v0.1.10^{commit}'` gave, and `0.1.10` in 0.10 s; `apply --url … --platform cursor` installed both roots at 0.1.10 in 0.62 s. |
| Pinning, drift and invalid-highest refusals hold on that source. | `apply --checkout` from a depth-1 fetch of v0.1.10 installed it; after an edit to `dough-update/SKILL.md`, `apply --checkout --force` refused with `Pinned checkout differs from its tagged shipped directory` and the target stayed empty; a v0.1.11 tag at `VERSION` 0.1.9 refused with `Highest release v0.1.11 is invalid; not falling back` leaving the target and `TMPDIR` empty. |
| The full-payload fixture is the selection files' main cost. | `node Distribution/tests/support/release-source.mjs <dest> latest` took 3.40 s; the five selection files each build it at least once. |
| A non-browser spec under `e2e/distribution/` runs through the E2E runner and fails on a failing assertion. | A scratch `e2e/distribution/zz-scratch-route.spec.ts` importing `pageTest.ts`, running `install.sh --source <repo>` into its output path and expecting a wrong `VERSION`, run by `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- e2e/distribution/zz-scratch-route.spec.ts`, exited 1 with `Received: "0.3.121"`; the full install took 1.6 s. |
| Selection and ordering have one shell implementation each. | `resolve_release_window` (`open-dough-release-resolve.sh`) is the only selector, called by `resolve_url`, `fetch_release` and `require_pinned_checkout`; `compare_versions` (`open-dough-release-version.sh`) is also called by `open-dough-release-apply.sh`, `open-dough-release-baseline.sh` and `open-dough-release-leftovers.sh`. |

## Ordered slices

### 1. Select the release from a tag listing

Type: Behavior
Status: done

Given a tag listing, the checked selection returns the highest numeric
release with its tagged commit (peeled for an annotated tag) and the previous
release: v0.1.10 over v0.1.2 and v0.1.1 regardless of tag dates, v0.9.0 over
v0.08.0, a component beyond 64 bits ordered numerically, non-release and
pre-release tags ignored, and a listing without numeric releases refused.
`resolve-url` on a small tagged source with an untagged higher head prints the
same selection.

Proof: Node cases call the module with listings built from fixture facts;
one case runs `resolve-url` on a small tagged source. Swap the peeled and
plain commit preference, then compare components as strings, in scratch
edits and observe the matching cases fail; pass a wrong listing shape and
return an unknown outcome and observe both static-check diagnostics. Then
retire `compare-versions.sh`. Run the shell callers of `compare_versions`
(the update, baseline and leftover files in `Distribution/tests/installation`).

### 2. Install the selected release or refuse without leftovers

Type: Behavior
Status: done

Given small tagged sources, public `apply --url` installs the selected
release in both roots, printing `Source:`, `Release: <tag> (commit <sha>)` and
`Outcome: installed <version>` and recording the source's physical path; the
release's `install.sh` given a relative `--source` records the same path.
A source with only non-release tags, a highest tag whose `VERSION` or
changelog disagrees, or an unreachable source refuses with today's message,
no fallback, the target untouched and the owned `TMPDIR` empty.

Proof: cases run the public commands on small tagged sources and snapshot
the target and `TMPDIR`. Make the selection fall back to the next release on
an invalid checkout, and skip the temporary checkout's removal, in scratch
edits and observe the matching cases fail. Then retire
`install-latest-release.sh` and `apply-temp-cleanup.sh`.

### 3. Run only the inspected pinned release

Type: Behavior
Status: done

Given a small tagged source whose default branch carries a poisoned helper
and installer, a clean pinned checkout of the latest tag installs through
`apply --checkout` and the default-branch installer never runs; a checkout at
another commit, or with an untracked or edited shipped file, refuses ordinary
and forced apply before any write. The public guide's inspected direct
install installs the pinned release, and refuses without writes when a newer
release is tagged after inspection, removing its checkout.

Proof: cases on small tagged sources record the leak file and snapshot each
target. Drop the HEAD comparison, then the drift check, in scratch edits and
observe the matching cases fail. Then retire `pin-and-inspect.sh` and
`pin-apply-refuses-checkout-drift.sh`.

### 4. Install and update the complete shipped payload once

Type: Behavior
Status: done

Given a target with empty host settings, unrelated skills in all three skill
roots, a project file and a committed baseline, installing the older complete
release and then updating without a URL leaves both native roots holding the
working tree's shipped payload byte for byte, `VERSION` at the newer release
and `SOURCE` at the source's physical path, Codex, Cursor and Claude hook
registrations complete, internal maintainer skills and repository guidance
absent, the installed CI mailbox and trunk-closure entry points importable,
unrelated files kept and `HEAD` unchanged.

Proof: the E2E above. Skip the Claude root's `VERSION` write and the hook
registration step in scratch edits and observe the journey fail each time.
Move the current-malformed ordering scenario to a small-release `install.sh`
case and observe it fail with hook preflight skipped. Then retire
`install-public-payload.sh`, `install-omits-internal.sh`,
`assert-public-payload-install.sh` and the `install-all-tools.sh` scenarios
whose successors are on trunk, under Current decisions.

## Verification and measurement

Use the [shared timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).
Before slice 1, time the eight named files under one runner and worker count
and count their scenarios. After slice 4, repeat under comparable load and
report Node case count, median, p95, maximum, cases over 100 ms with what each
pays for, small-source setup, file startup, full family elapsed and the E2E's
seconds in the E2E group. Compare retained CI file totals with
[run 47464691067](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts)
and report a missing hosted sample as pending.

Focused proof for slices 1–3, with Bash 5 on `PATH`:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/installation/<new selection and pinning case files> \
  Distribution/tests/installation/update-skip-verified.sh \
  Distribution/tests/installation/update-refuses-unverifiable.sh \
  Distribution/tests/installation/update-removes-dropped-files.sh
```

Substitute the successors plan 986 or 987 left for the three update files
when they have landed. Add the scoped typecheck. For slice 4:

```sh
npm run --silent lint -- --authored && \
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:e2e -- e2e/distribution/<install and update spec>
```

Before the last commit, run `Distribution/tests/installation` once on AC
power under `caffeinate -s -i`, because `compare_versions` and the release
fixtures are shared across it, and confirm
`OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh` lists each
new file and no retired one.

## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| The highest numeric tag wins over dates, branch heads and leading zeros | Slice 1 |
| A wrong listing or result shape fails the static check | Slice 1 |
| An invalid highest release, no release or an unreachable source refuses with no fallback, writes or temporary leftovers | Slice 2 |
| The selected release installs through `apply --url` and records its source | Slice 2 |
| Pinned installs run only the inspected release and refuse drift or a later release | Slice 3 |
| The complete shipped payload installs and updates in both layouts with hooks and version recorded | Slice 4 |
| The installer refuses malformed settings before a payload write | Slice 4, moved case |
| Each retired file has a surviving case that failed under a deliberate fault | Slices 1–4 |
| Family timing meets the shared criteria | Verification and measurement, after slice 4 |

## Concern evidence

Slice-plan refinement was not needed: each slice owns one selection,
refusal, pinning or journey outcome with its own proof and retirement. This
review identified no remaining slice-specific concern; the order of landing
against plans 986–988 is handled under Current decisions.

## Execution

Story Branch Mode, Rio-chan, publisher `dashboard-territory.local-open-dough`.
Checkout `/Users/terryyin/git/open-dough/.worktrees/verify-release-selection-and-one-complete-instal`,
branch `codex/verify-release-selection-and-one-complete-instal`, integration
checkout `/Users/terryyin/git/open-dough`, target `origin/main`. Established
start `8bb41b5e99a1f339c3234af87c0ffa39c99a005d`; Take accepted on trunk
and story branch at `f032f71df22414fe2863fa46771f4af766878322`. Changed
since readiness review, retained Ready; checkout locked install and authored
lint succeeded. GitHub Actions `ci.yml` push observer on the story branch:
coordinator `rio-989`, directory `/tmp/dough-ci-501/watch-oE2N1M`,
PID 97311, session 8059, cell g132:8. Trunk Take CI unobserved.

### Pre-change measurement

At the Take revision, macOS, Node 24.21.0, Bash 5.3.20, AC power,
load 10.98; four workers. The eight files passed in 48.04 s elapsed.
Run: `OPEN_DOUGH_TEST_JOBS=4 caffeinate -s -i bash scripts/test.sh`
with the eight paths below, with Bash 5 on PATH and runner times
retained in the checkout's Git evidence directory (`baseline-times.tsv`).
CI reference artifacts `test-times-1`, `test-times-2`, `test-times-3`
from run 47464691067 downloaded and inspected successfully.

| Original file | Shell scenarios (operation / distinct assertion group) | Local seconds | CI seconds |
| --- | ---: | ---: | ---: |
| install-latest-release.sh | 8 | 21.3 | 9.5 |
| pin-and-inspect.sh | 5 | 36.8 | 10.2 |
| pin-apply-refuses-checkout-drift.sh | 5 | 7.7 | 3.3 |
| apply-temp-cleanup.sh | 2 | 7.5 | 2.2 |
| compare-versions.sh | 9 | 6.3 | 1.7 |
| install-all-tools.sh | 10 | 43.7 | 27.4 |
| install-public-payload.sh | 1 | 3.5 | 2.7 |
| install-omits-internal.sh | 3 | 4.7 | 3.1 |
| Total | 43 | 131.5 | 60.1 |

The source dependency is satisfied by plan 984; at the Take plans 986–988
are still active, and the latter two workspaces contain unlanded code.
The remaining install-all-tools scenarios at this base are the two fresh
entry contexts, two repairs, one repeat no-op, four malformed/conflicting/
unsafe settings refusals and one no-URL update; installer decision scenarios
are already gone. Reconcile accepted siblings before retiring any further
cases. No product path or behavior is removed by the test retirements.

### Slice 1 proof

The checked `open-dough-release-selection.mjs` owns numerical ordering
(BigInt), numeric tag refs, preferred peeled commits and the selection
result. Its CLI preserves tab-delimited shell output using the same rule
for recorded-tag listing; Bash 3.2 remains supported. Direct tests
`release-selection.test.mjs` (eight cases) and public
`resolve-url.test.mjs` (one real tagged small-source case) passed.
The small source is supplied through `makeMe.aRelease.with({payloadSource:
makeMe.anInstallRelease.in(directory).please().release, ...})`, then the
existing repository builder; full releases retain their default source.
The two scratch faults (plain before peeled, string comparison) failed
the corresponding direct cases; TS2353 and TS2322 rejected the wrong
listing and the unknown outcome. Retired compare-versions.sh.

Plan 988 integrated at a697cdc3c and source freshness exposed amended
links. Absorbed the links, fast-forwarded to b118a9d82, replayed the
owned slice patch without conflicts, and renewed proof. Both combined
hook-registration Node files, selection tests, real resolve-url,
install-latest-release.sh, update-skip-verified.sh,
update-refuses-unverifiable.sh, update-removes-dropped-files.sh,
repository-release.test.mjs and scoped typecheck passed. Independent
refactor centralized peeled-tag selection and normalized the fixture
source at completion; affected focused proof and whitespace passed
again, hook proof unaffected. Full suite remains deferred to slice 4.
Detailed pre-refactor observations and clock records are in the
checkout Git evidence directory, s1-return.md. No overrun.

Slice 1 published at b140e214d. CI run 47528738187, attempt 1,
Distribution Tests (3/3) detected missing installer selection modules
in four evaluation fixture identity families. Reproduced eight missing
input diagnostics; repair uses tracked .mjs discovery and existing import
closure instead of a hard-coded input list, independently refactored.
Guarded fixture-identity proof passed. Repair published af85de4c75d0,
same observer; slice 2's unfinished work was preserved and restored
by the CI repair stash receipt.

### Slice 2 proof

Eight real small-source cases in release-apply.test.mjs passed: selected
annotated release installs both roots; direct installation from relative
source records physical path, unrelated files kept; no numeric tag,
unreachable source, disagreeing VERSION and changelog and missing
dated changelog refuse without writes or owned temporary leftovers.
Scratch invalid-highest fall-back fault failed three cases; skipped
cleanup failed six cases with actual tmp.* leftovers. The initial
cleanup fault passed because macOS mktemp ignored TMPDIR without a
template; production now explicitly uses the private TMPDIR template
(the unset fallback was also probed). Conditional-errexit previously
lost the metadata failure under validation, so explicit propagation
now preserves the intended invalid-highest refusal. Retired
install-latest-release.sh and apply-temp-cleanup.sh after matching proof.

Guarded focused suite (release-apply, release-selection, resolve-url,
update-skip-verified, update-refuses-unverifiable, update-removes-dropped-files)
and scoped typecheck passed. On resuming after CI repair the direct
install.sh suite passed, retaining independent direct metadata refusal.
Independent refactor found no changes needed; no further test launch.
Detailed run records and fault assertions: checkout Git evidence
s2-return.md, s2-tmpdir-portability.md. No overrun.

### Execution held — CI frontend connection diagnosis

Slices 1 and 2 delivered on the remote story branch: b140e214d,
af85de4c75d0 (CI evaluation-identity repair), and ec53968aa8f3d60a122b8e886c6b089f77d02660.
Slice 3 is next; neither it nor slice 4 has started. CI run
47529939480 attempt 1, job 145704640038, reported the tester startup
timeout (376/377 files; 1136 passing assertions), then was superseded
by slice 2 publication. The origin of this failure remains unconfirmed;
no application assertion failed, but it is not an infrastructure waiver.

Round 1: one instrumented full frontend run under the AC local gate
passed 377/377 files and 1137/1137 assertions, 216.42 s, 0/1 matching
reproduction. Round 2 recovered the exact DD-671 finding and previous
controlled stale-waiter reproduction at edc4fb196: replacement upgrade
101 despite initial 503, same tester, then 60 s connect timeout. Five
prior hosted capture runs had no recurrence. The human-owned recurrence
decision in [DD-671](../../../docs/maintainer/project-test-findings.md#dd-671)
requires the maintainer to choose another passive capture window versus
pursuing the deferred Vitest patch on the local reproduction alone.
No diagnostic code changes or extra hosted run were made. Record
`open-dough/evidence/frontend-browser-connection-47529939480.md` in
this checkout's Git directory holds observed logs, hypotheses, commands,
and the proposed bounded one-attempt capture and cleanup. Await the
maintainer decision before further dependent execution; retain Taken,
branch and workspace. Source readiness is unchanged.

Diagnosis paused after round 2, 4.8 cumulative active minutes.
Observer stop receipt /tmp/dough-ci-501/watch-oE2N1M: stopped,
recordedThrough 3, deliveredThrough 3, unread 0, pendingCi unobserved;
PID exit confirmed. Resume with a new stream under the same coordinator
after the maintainer's decision.

Developer chose the recommended passive capture for a single bounded
hosted attempt. Resumed round 3; observer coordinator rio-989, directory
/tmp/dough-ci-501/watch-L7ijvm, PID 30002, session 45753, cell g150:4.
Round 3 preflight on and off passed the exact chart marks file, one case
each. Off created no capture; on observed 20 safe records, paired
browser/server 101 and tester prepare success, artifact survived runner
cleanup. Restored the exact prior passive modules and narrowed runner
gate to this branch's push. Stop after one hosted attempt, classify
paired upgrades/prepare/renderer evidence, remove capture before landing.
A passing run is not a repair. Prior reviewed capture is kept verbatim
except branch gate; no durable product refactoring in this probe.

Hosted capture accepted at 9da212865ca7ff2c5a1e6fa18c95391fe9141634,
run 47532027610 attempt 1. Frontend job passed; capture artifact retained
3,467 records / 724,029 bytes, all 383 paired handshakes 101, all 377
tester identities acknowledged and prepared successfully, all 23 resets
after prepare. One unnamed spec path, identity still matched. No timeout
or capture error; 0/1 hosted matching recurrence. Full workflow remained
pending after await timeout (all Distribution jobs, frontend, backend,
lint/types and four E2E shards passed). No cause confirmation or waiver.
Cleanup restores four diagnostic paths byte-identically to the pre-capture
base ec53968a; guarded exact chart-marks case passed after removal.
Three authorized diagnosis rounds exhausted; await a maintainer decision
on the unresolved CI failure (targeted patch from local reproduction,
additional diagnosis authority, or an explicit scoped exception).

Developer approved the recommended one-off exception for the specific
frontend tester-connection failure in run 47529939480 attempt 1, job
145704640038: leave DD-671 open and continue slices 3–4. This is not a
cause confirmation or blanket waiver. Capture removal 141fd0db was
accepted and its ordinary CI run 47533135846 completed successfully.
Previous observer stopped with zero unread events and PID exit confirmed.
Rearmed coordinator rio-989: /tmp/dough-ci-501/watch-wKuO3s, PID 88892,
session 11149, cell g179:8. Source freshness at f9b682550e268ab735e9f2f60542c7cedc2dfde5
identified only landed sibling link amendments. Both 986 and 987 landed;
reconciling their product changes before slice 3.

### Sibling reconciliation before slice 3

Merged pinned trunk f9b682550e268ab735e9f2f60542c7cedc2dfde5 (986 and 987
accepted). Retained incoming update decisions and history, explicit
metadata propagation and portable TMPDIR. The sibling's tracked installer
identity input discovery subsumes our CI fixture fix. Shared version
ordering now also serves the Node update decision; no duplicate ordering.
Kept the historical sibling's explicit payload model and normalized our
small-release cases to `makeMe.aRelease.withInstallPayload(request).with(facts).please()`;
the marker is a single fact and shared formatter, full-payload default
unchanged. Combined focused 12-file installation/support proof, scoped
typecheck and evaluation identity proof passed; independent refactor
renewed resolve-url, release-apply, repository-release and typecheck proof.
No unresolved conflicts; prior slice statuses retained. Detailed evidence:
checkout Git evidence siblings-reconcile-return.md and siblings-refactor.log.
Both siblings' prior shell coverage successors are now available; use them
for remaining proofs. All current install-all-tools scenarios are owned
by this story (complete payload contexts, malformed current, no-URL update).

### Slice 3 proof

Sibling reconciliation accepted at 5232cb43566f29fb6e922a8e7ac0f5d896385dd6.
Eleven small-source cases in pinned-release.test.mjs and
inspected-install.test.mjs passed, using real annotated tags, private
targets, the public Bash 3.2 command and both actual guide Bash blocks.
The default-branch execution sentinel remains absent on valid pin and
refusals. Wrong HEAD, shipped untracked and edited files refuse both
ordinary and forced apply with unchanged target; direct install succeeds
and removes the inspected checkout, and a newly tagged release after
inspection causes refusal and checkout cleanup. Scratch-only HEAD guard
omission failed both expected cases; drift guard omission failed all four
expected cases, no other failures. Restored scratch guard before retiring
pin-and-inspect.sh and pin-apply-refuses-checkout-drift.sh. Combined
12-file focused suite and scoped typecheck passed. Independent refactor
consolidated apply command construction, affected pin/apply cases and
typecheck passed; direct guide proof unchanged. Whitespace clean; no
overrun. Full proof in checkout Git evidence s3-return.md and s3-refactor.log.

### Slice 4 proof and timing

The non-browser Playwright spec `e2e/distribution/install-and-update.spec.ts`
exercises complete two-release tagged source, old tagged Cursor install,
no-URL Claude update, both roots' independently enumerated shipped bytes
and records, three native hook registrations, unrelated file bytes,
committed HEAD unchanged, internal guidance absent, benign installed
entry imports and actual installed custom-attempt proof reader. Test
target includes tab and space. Two small real install preflight cases in
install-source-preflight.test.mjs observe malformed current settings
refusal before reporting current and unsafe source refusal without writes.
Three isolated faults failed at intended assertions: Claude VERSION
remained old, skipped hook registration left incomplete status, omitted
preflight printed premature current result. Retired install-all-tools.sh,
install-public-payload.sh, install-omits-internal.sh and helper
assert-public-payload-install.sh after proof. Independent refactor
retained all assertions, test-scoped private work cleanup, named steps;
removed unused internal_skill_names from surviving shared helper.
Guarded focused Node, E2E, Distribution and dashboard Node typechecks
passed; refactor re-proved surviving helper caller and E2E.
Full report and logs s4-return.md, s4-refactor.log in Git evidence.
No overrun.

**Local comparison.** Initial baseline 48.04 s at load 10.98 was high;
paired scratch baseline at f032f71df, same 4 workers and AC, load 3.19,
passed in 10.96 s elapsed (32.6 s file sum; 43 original shell operation
groups). Scratch checkout retired after clean result. On the candidate
load 3.04–3.27, same runner and workers, six replacement Node files
passed in 3.85 and 3.65 s elapsed, 9.3 and 8.6 s file sums. The E2E
group's timing reporter recorded 5.8 s for the new spec, 7.18 s elapsed
including focused runner startup. Replacement scheduled file seconds
including E2E are 14.4 s against 32.6 s paired baseline (56% less);
do not add unrelated parallel CI wall times. Original higher load run
separately retained. Node 30 cases (8 selection, 1 resolve, 8 apply,
9 pinned, 2 inspected, 2 preflight) and one E2E: hook repair/refusal
variants independently moved by sibling 988, duplicates consolidated.
A scratch extra Node reporter on the unchanged four-worker runner
retained case durations. First median 359 ms, p95 605 ms, max 659 ms;
repeat median 337 ms, p95 604 ms, max 665 ms; 20 cases over 100 ms,
none over one second. Direct 8 selection cases total 1.3 ms. The
20 outliers pay for real isolated creation of tags, checkout, install,
apply or preflight, and cleanup: 9 pinned (259–605 ms first sample),
2 direct guide (598–659), 7 apply (131–598), 1 real resolve (363),
1 malformed preflight (434); the remaining cases are below 100 ms.
Representative one-tag small-source setup + cleanup measured separately
three times: 144–168 ms setup, 19–21 ms cleanup, no shared mutable
fixture between cases. File startup/runner residual approx. 0.7 s total
(file sum minus measured cases; file rounding 0.1 s). Detailed per-case
JSONL, timing TSV, and setup samples retained in checkout Git evidence.
The six files remain discovered by test-jobs.sh, none of eight retired
files present. Full installation directory 32 checks passed in 15.60 s
under AC caffeinate -s -i with Bash 5, four workers. CI reference run
47464691067 file totals 60.1 s retained; exact hosted candidate sample
pending at delivery.

### Outcome retrospective

Review at delivered revision 2d813b85021ae315cfa54cde7f110f0d0bdf68d6;
attributable slices b140e214d, ec53968a, 3e79e33d8, 2d813b850;
af85de4c7 repaired the fixture identity, 5232cb435 reconciled incoming
siblings; 9da212865/141fd0dbb were temporary diagnosis and removal.
Exclude incoming sibling commits from story attribution. Compare original
Take f032f71df and selected seed, review current combined files against
the proof map. All original promises have maintained independent
observations and required deliberate faults (including metadata and
TMPDIR portability defects found by proof). Checked release selection
and update decision now share ordering, Git retrieval and pinning retain
the shell entry; small-source fixture uses existing domain builder.
No remaining production residue or supported actual defect found in
the delivered scope. E2E was added for the representative full
interaction, not used to drive the earlier direct selection work; the
direct selector and small real Git cases stay on the Node runner.
The one full E2E owns real tagged install and recorded-source update;
finer refusal/ordering observations stay in the smaller checks.
No correction or backlog change recommended. Runtime test-optimization
direction remains supported; quantify actual CI cost with the retained
hosted sample and already queued single-job story, not just local
file sums. No native host acceptance claimed. Exact CI pending, prior
frontend exception limited to named attempt. Process selected and
deferred into wrap-up after automatic Intent Coverage because the story
retired and relocated existing proof.

## Execution complete

Product advice: no change. Keep the queued Distribution single-job
measurement direction; retain one full E2E and the smaller direct/real
Git tests. Compare hosted cost with the campaign baseline before treating
the local gains as hosted throughput. DD-671 remains open under the
developer's specific exception.

### Hosted completion and cost

Execution record 5bd6015f3443d480b8b9c6cba246fcaf8c85aa30 was accepted;
completion receipt inherited exact delivered revision 2d813b85021ae315cfa54cde7f110f0d0bdf68d6
CI run [47583465104](https://github.com/terryyin/open-dough/actions/runs/47583465104),
attempt 1, success, records-only head undiscovered per paths-ignore.
Observer shutdown confirmed, unread zero. This is execution-branch
proof, not trunk integration evidence.

Hosted artifacts downloaded (Distribution test-times and e2e-times).
Six Node file totals: pinned 2.9 s, apply 2.4, inspected 1.1, preflight
0.8, resolve 0.5, selection 0.2 = 7.9 s; new E2E 4.7 s. Combined
scheduled file total 12.6 s versus reference 60.1 s (79% reduction in
this family; not end-to-end CI wall time). Sibling moves account for
some previously overlapping hook cases and the before/after uses the
stated eight files, not a claim of deletion-only cost. One-job story
still needs its own five comparable trunk runs and reserve screen.

Automatic Intent Coverage at delivered revision 2d813b850: Caught.
Maintained independently enumerated E2E assertion failed on a single
ordinary omitted payload file, independent actual install witness
confirmed omission in both roots despite successful install, restored
same focused proof passed. No follow-up. Full report retained in
Done record through complete; temporary probe checkout retired.

Deferred process review applied after coverage: trace missed indirect
fixture identity consumers at slice 1, matching existing ODF-150;
recorded one occurrence with exact CI evidence. The intentional
CI/implementation overlap and the developer-authorized diagnosis
and scoped exception were not process failures. Bounded log remains
1,000 physical lines. No further process finding supported.
