# Verify update decisions against small recorded baselines

**Identity:** SEED-464#verify-update-decisions-against-recorded-baselines

**Source:** [Verify update decisions against small recorded baselines](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-update-decisions-against-recorded-baselines)

## Goal and scope

Give maintainers fast, specific feedback on the update decision over both
native roots: refuse an unverifiable record or an edited installation, leave a
verified current one unwritten, update a verified older one, and replace any
installation under force. Move that decision from
`open-dough-release-baseline.sh` and the equal-version and force branches of
`apply_release` into the checked install operation from
[plan 984](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md),
and prove it with Node cases on small real releases and baseline directories.
Shrink the full-payload shell checks to the Git-dependent refusals on a small
tagged source.

Leftovers, historical release formats and the comparison's new-path and
collision rules belong to the payload-change story. Tag selection, pinning and
the full-payload journeys belong to the release-selection story. The
equal-version host-hook cases of `update-skip-verified.sh` belong to the host
hook story.

## Dependency

The story waits on
[SEED-464#verify-installation-at-the-payload-boundary](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary)
(recorded in the seed). Before slice 1, read plan 984's delivered module,
request model, builder and scoped check, and adjust names here to match them.

## Current decisions

- **Two-phase decision.** The update decision first reads each root's
  `SOURCE` and `VERSION` against the source URL, the latest version and the
  previous numeric release, and returns a refusal or the baseline versions it
  needs. Only then does the adapter fetch those baselines, and the second phase
  verifies every root's managed bytes against its baseline directory and
  returns current, update or a refusal. This keeps today's rule that an older
  sibling refuses before any fetch, with the ordering visible in the result
  type. Force bypasses both phases.
- **Comparison at its new owner.** The second phase compares an installed root
  with a baseline release (skills directory and managed paths, as plan 984's
  request carries them) through the byte matcher plan 984 exports. The adapter
  still produces each release's managed path list from the shell inventory.
  The payload-change story varies release formats and paths against this owner.
- **Adapter keeps Git and ordering.** `apply_release` keeps argument parsing,
  source and tag resolution, baseline fetching, leftovers, the equal-version
  host-hook finish, the installer call and every message and exit code. It
  passes resolved roots, records and directories to the operation and prints
  the refusal it returns.
- **Small tagged source for the public check.** No fixture builds a small
  tagged source today: `release-source.mjs` ships the working tree's full
  payload in every revision. Slice 4 tags plan 984's small-release builder
  output in a repository through the existing repository builder rather than
  adding a second release model.
- **North Star.** Follow
  ["Make production code directly testable instead of growing test support"](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  test support gains only builder steps for recorded roots and baselines.
  Apply [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  authoring cases, as AGENTS.md requires. Unit cases stay on the Distribution
  Node runner, per
  ["Plain Vitest for unit tests; Playwright only for E2E"](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
- **ADR 0004 and 0005.** The public `apply` keeps its behavior under
  [ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md).
  Deterministic checks carry this change under
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md); no
  host integration changes.
- Keep the adapter runnable under macOS system Bash 3.2. Run
  `npm run --silent format` before committing and follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| The public `apply` decides correctly on a small tagged source. | At `2c49ada77`, macOS, load about 5: a private repository holding `install.sh`, `Distribution/src/install/*`, a dated `CHANGELOG.md`, `VERSION` and three skill files, tagged v0.1.0–v0.1.2. `install.sh --platform cursor` from v0.1.1, then `bash Distribution/src/install/open-dough-release.sh apply --target <p> --platform cursor`: updated both roots to 0.1.2 in 0.79 s; repeated, "both installations are current" in 0.31 s; from a copy with the Claude root's `dough-land/SKILL.md` edited, "Installed files do not match recorded release 0.1.1" and refused in 0.49 s with 0.1.1 kept. An undated `CHANGELOG.md` entry stops the install ("Missing dated changelog entry"), so the slice 4 builder writes dated entries. |
| The decisions to move have one caller. | `release_baseline_candidates`, `all_roots_verified_for_release`, `recorded_baseline_unchanged`, `finish_equal_version_host_hooks` and `run_installer` are referenced only in `open-dough-release-baseline.sh` and `open-dough-release-apply.sh` (`git grep` at `2c49ada77`). |
| Who runs the real `apply`. | Only the thirteen files under `Distribution/tests/installation/` that `git grep` finds at `2c49ada77`. The dashboard's `worktreeReleaseApply.ts` is covered by `worktree-release-apply.spec.ts` through `fakeReleaseApply.sh`, not the real command, and no `e2e/` file references `open-dough-release.sh`. Slices 2–4 run the installation directory. |
| The install operation, builder and scoped check exist. | Not yet: plan 984 creates them. This is the recorded dependency, not a premise this plan settles. |

## Ordered slices

### 1. Refuse an unverifiable record before any baseline is requested

Type: Behavior
Status: done

Given two roots and the source's URL, latest and previous versions, the first
phase refuses a missing or malformed `SOURCE` or `VERSION`, a `SOURCE` that
differs from the source, an installation newer than the latest and one older
than the previous release, each with today's message and no baseline version
requested. A clean older installation requests one baseline version per
distinct recorded version. `release_baseline_candidates` and its callers in
`apply_release` call the operation.

Proof: Node cases build the roots with the `makeMe` builder. A scratch edit
that drops the window's lower bound fails the older-than-previous case.
Extend the scoped static check to the new module and its test caller, and
observe a wrong request field and an unknown result rejected in a scratch
edit. Retire the missing and malformed record and the newer-than-source cases
of `update-refuses-unverifiable.sh` after the fault is observed; run the rest
of that file.

Delivered: `decideFromRecords` in `open-dough-update-decision.mjs` returns a
refusal or `baselines-needed` (roots with installed versions, one baseline per
distinct version); `release_baseline_candidates` calls it through
`open-dough-update-decision-cli.mjs records`. Cases in
`update-record-decision.test.mjs` use `makeMe.anInstallRelease.withRootsRecordedAt`.
The lower-bound fault failed the window case; the typecheck rejected a
`previos` field (TS2561) and an `"unknown"` outcome (TS2367). All 30
installation files passed. The entry root's missing and malformed `SOURCE`
cases stay in the shell file: `apply_release` reads that record before the
decision, so slice 4 keeps them on the small tagged source.

### 2. Verify each root against its recorded baseline

Type: Behavior
Status: done

Given each root's baseline directory, the second phase returns a refusal
naming the recorded release when a managed file in either root is edited or
missing, current when both roots verify at the latest version, and update
otherwise. The adapter leaves a current installation to the host-hook finish
and an update to leftovers and the replace-verified install, as today.

Proof: Node cases plant an edit in the Claude root and a missing file in the
Codex/Cursor root and observe the refusal with both roots byte-identical. A
verified equal installation returns current with managed mtimes unchanged.
Skip the sibling root in a scratch edit and observe the Claude-root case fail.
Then retire the edited and missing cases of `update-refuses-unverifiable.sh`
and the intact no-op case of `update-skip-verified.sh`.

Delivered: `decideFromBaselines` returns a refusal, `current` or `update`
through `matchPayload`. `ordinary_update_decision` fetches each distinct
baseline once, then calls the CLI's `baselines` phase with each root's
`managed_payload_entries` (delivered or must-be-absent paths, shared with
`managed_payload_unchanged`, so plan 987's collision and withheld rules keep
one home). All baselines are now fetched before any root is verified. The
skipped-sibling fault failed the Claude-root case. Both record readers share
`readRecordText`. Follow-up for plan 987: the first-mismatch walk exists in
the shell `managed_payload_unchanged` (for `compare-payload`) and the Node
`firstMismatch`; moving the shell comparison should leave only one.

### 3. Replace any installation under force and keep client files

Type: Behavior
Status: done

Under force, the decision returns a forced replacement for an edited,
incomplete, equal or newer installation and for one with no records when a
source is supplied, and plan 984's operation performs it.

Proof: Node cases compose the decision and the install operation on a small
release. Both roots hold the latest bytes and records, and a `LOCAL.md`
sidecar and `.planning/open-dough.json` keep their bytes. Refuse a newer
installation under force in a scratch edit and observe that case fail. Then
retire `update-force-restores-latest.sh` and
`install-preserves-open-dough-json.sh`.

Delivered: `decideFromRecords` with `force` returns `forced` before reading
records; the CLI's `records --force` prints it and `apply_release`'s force
branch proceeds only on it. `update-force-decision.test.mjs` composes the
decision with `installPayload` for edited, incomplete, equal, newer and
recordless installations; refusing a newer installation under force failed
only the newer case. Both shell files shrank instead of going: their
remaining checks are public-command and configuration observations that no
other check makes (see G2).

### 4. Keep the Git-dependent refusals on a small tagged source

Type: Behavior
Status: done

Through the public `apply` on a small tagged source, an ordinary update of a
clean older installation reaches the latest release, and an unavailable source,
an unavailable tag, a tag whose `VERSION` disagrees, a single-release window
and an older sibling (with no fetch traced) each refuse with both roots
unchanged.

Proof: rewrite `update-refuses-unverifiable.sh` on the small tagged source and
observe each refusal. Break `resolve_tagged_release`'s version check in a
scratch edit and observe the mismatch case fail. Run the installation
directory.

Delivered: `release-sources.mjs` gains small shared sources (`small`,
`small mismatch`, `client origin`) through `makeMe.aRelease` with `removed`
facts, since `makeMe.anInstallRelease` builds no Git history. The refusal file
adds the ordinary update to 0.1.10 and keeps the entry root's `SOURCE`,
unavailable source and tag, version mismatch, single-release window and
no-fetch older sibling. The two force and configuration files moved onto the
small source; force now also proves no configuration is created. Disabling
the tag version check failed the mismatch case; an installer writing
`.planning/open-dough.json` failed both configuration files.

## Execution complete

Product advice: no change to this story's outcome. For the siblings: plan
989's "version ordering has one owner" should adopt the private
`compareVersions` in `open-dough-update-decision.mjs` rather than add a second
Node ordering; the shell `compare_versions` keeps its remaining callers in
`open-dough-release-resolve.sh`, `open-dough-release-leftovers.sh` and
`open-dough-release-version.sh`. Plan 987 should leave one first-mismatch
walk when it moves `managed_payload_unchanged` (Node `firstMismatch` already
reads the shared `managed_payload_entries`). Both can reuse the small shared
sources in `Distribution/tests/support/release-sources.mjs`. Process review
is deferred into wrap-up with its Intent Coverage check.

## Verification and measurement

Use the [shared timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).
Before slice 1, time `update-refuses-unverifiable.sh`,
`update-skip-verified.sh`, `update-force-restores-latest.sh` and
`install-preserves-open-dough-json.sh` (86.9 s in run 47464691067) under one
runner and worker count. After slice 4, repeat under comparable load and
report Node case count, median, p95, maximum, cases over 100 ms with what each
pays for, file startup, the shrunk shell file and the remaining
`update-skip-verified.sh`. Count scenarios before and after so merged names
cannot pass as a saving. Compare retained CI file totals with that run and
report a missing hosted sample as pending.

Before slice 1 (4 jobs, load 10→19): `update-refuses-unverifiable.sh`
128.0 s, `update-force-restores-latest.sh` 37.3 s,
`install-preserves-open-dough-json.sh` 34.5 s, `update-skip-verified.sh`
32.3 s; 232.1 s summed.

Focused proof, with Bash 5 on `PATH` (`scripts/test.sh` takes files, not
directories):

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:distribution \
  && bash scripts/test.sh Distribution/tests/installation/*.sh \
  Distribution/tests/installation/*.test.mjs
```

After slice 4 (4 jobs, load about 4, so lighter than before):
`update-refuses-unverifiable.sh` 5.6 s, `update-skip-verified.sh` 5.1 s,
`install-preserves-open-dough-json.sh` 3.2 s,
`update-force-restores-latest.sh` 2.9 s; 16.8 s summed against 232.1 s.
Node: 15 cases in two files (10 record and baseline, 5 force), median about
13 ms, maximum 21 ms, none over 100 ms; file startup 0.1–0.2 s. Scenarios:
the refusal file went from 12 to 8 (record, window and edited-root refusals
moved to Node), the force file from 6 to 2, the configuration file from 5 to
3, and `update-skip-verified.sh` lost its intact no-op case to Node. The
hosted CI comparison with run 47464691067 (86.9 s) is pending until CI runs
the final revision.

Add the new case file and the scoped typecheck. The installation directory
takes a few minutes: per AGENTS.md run it on AC power under
`caffeinate -s -i`. Confirm discovery of the new file with
`OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh`.

## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| Unverifiable records refuse before any baseline is requested | Slice 1, plus the traced no-fetch case in slice 4 |
| An edited or incomplete root in either tool refuses with both roots unchanged | Slice 2 |
| A verified current installation stays unwritten | Slice 2 |
| A clean older installation updates to the latest release | Slice 2 decision, slice 4 public command |
| Force replaces any installation and keeps sidecars and configuration | Slice 3 |
| Git-dependent refusals keep their public-command check | Slice 4 |
| A wrong request or result shape fails the static check | Slice 1 |
| Each retired case has a surviving case that failed under a deliberate fault | Slices 1–4 |
| Family timing meets the shared criteria | Verification and measurement, after slice 4 |

## Story obligations

### G1. Unreadable VERSION loses the host diagnostic
Reported: slice 1 — "If `VERSION` exists but can't be read, the old shell `read_record` let bash print its own \"Permission denied\" line on stderr before \"Malformed installed record: <path>\". The new `readOneLine` returns `malformed` without that line."
Story clause: "refused with the existing message"
Disposition: proved by slice 2: "an unreadable VERSION keeps the host reader's diagnostic" in `Distribution/tests/installation/update-record-decision.test.mjs` asserts the host reader's `<path>: Permission denied` line before the unchanged refusal; only bash's `<script>: line N:` location prefix, which moved with every edit, became `cat:`

### G2. Two shell files survive with public-command checks (first reported in slice 3)
Reported: slice 3 — "I did not delete the two shell files as the plan asks; I shrank them. The remaining `update-force-restores-latest.sh` checks the recorded Source line against an origin decoy, the explicit-force outcome and trace lines, an empty owned temp directory after force and a record-write failure passing through `apply --force`; `install-preserves-open-dough-json.sh` checks that the payload never lists `open-dough.json` and that a first install and an ordinary update keep a configuration's bytes or absence. No Node case shows force creating no configuration where none existed."
Story clause: "deliberate fault shows the surviving case catches the regression"
Disposition: no user cost "fast, specific feedback when an updater change could": slice 4 moved every remaining check onto the small tagged source, so each file runs in about 3 s, and force now also proves no configuration is created; the checks are public-command and configuration observations no other check makes

## Concern evidence

Slice-plan refinement was not needed: each slice owns one decision with its
own fault and retirement, and the Git-dependent remainder is a separate
public-command slice. This review found no slice-specific concern. The names
in slices 1–3 follow plan 984's delivered model, which the dependency gates.
