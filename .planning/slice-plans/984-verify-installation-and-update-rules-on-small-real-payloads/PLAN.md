# Verify installation and update rules on small real payloads

**Identity:** SEED-464#verify-installation-at-the-payload-boundary

**Source:** [Verify installation and update rules on small real payloads](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary)

## Goal and scope

Give maintainers fast, specific feedback on the decisions one installer run
makes over both native roots: refuse, skip, install or replace, refuse an
unsafe destination, and certify only a verified copy. Move those decisions
from `install_payload` in shell to one statically checked production
operation behind the unchanged `install.sh` entry, and prove them with Node
unit cases on a small real fixture release. Retire the full-payload shell
variants each case replaces.

Update decisions, host hook classification, payload changes between releases,
release selection and the family's E2E belong to the four follow-up stories
the source names. `open-dough-release.sh`, the payload inventory, the native
layout and host-hook ordering keep their shell owners here.

## Current decisions

- **One operation, grown per slice.** A new checked module under
  `Distribution/src/install/` takes a request of resolved native roots
  (platform, root, destination), managed paths, the release's skills
  directory, version, recorded source and mode (ordinary, forced, replace
  verified). It returns each root's action and outcome. `install_payload`
  shrinks to the adapter: inventory, layout, hook preflight and apply around
  the operation, and the same messages and exit codes. Release fixtures in
  these cases carry no hook fragments, so no hook collaborator is substituted.
- **Byte copier reused in process.** `open-dough-payload-bytes.mjs` exports
  its match and copy-then-match as functions and keeps its command line, which
  `managed_payload_unchanged` still calls.
- **Narrow static check.** A scoped no-emit `tsc` run covers the operation,
  the byte copier and their test callers, and runs in the normal verification
  path. The four hook modules stay outside it: they hold about 90 diagnostics
  and belong to the hook story. If
  [plan 981](../981-prove-saved-baseline-reuse-once/PLAN.md) has landed its
  scoped check, extend that one instead of adding a second.
- **Fixture release as a data builder.** Following
  [North Star, "Make production code directly testable instead of growing test support"](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  test support gains only a `makeMe` builder for a small release and a
  two-root target. Apply [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md)
  before authoring cases, as AGENTS.md requires. Unit cases stay on the
  Distribution Node runner, per
  ["Plain Vitest for unit tests; Playwright only for E2E"](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
- **Node for every install.** The shipped payload already needs Node for its
  hook fragments. The shell `cp` and `cmp` fallback and the
  `OPEN_DOUGH_INSTALL_FAULT` switch leave with the shell copy in slice 4.
- **ADR 0004 and 0005.** The public entry keeps its behavior under
  [ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md).
  Deterministic checks carry this change under
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md); no
  host integration changes.
- Keep the adapter runnable under macOS system Bash 3.2. Run
  `npm run --silent format` before committing and follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed in the preparation worktree at `cec6936a3` on macOS, Node 24.21.0,
load about 5. Scratch files were removed.

| Premise | Consuming operation and result |
| --- | --- |
| The production installer handles a small release without Git. | A private release of `install.sh`, the install modules, `VERSION`, `CHANGELOG.md` and three skill files: `bash rel/install.sh --target <t> --source <rel> --platform cursor` installed both roots in 0.09–0.28 s, repeated as "already current; left unwritten" in 0.10 s and replaced under `--force` in 0.11 s. The full 367-file payload took 1.94 s. |
| No static check covers the install modules today. | A scratch `@ts-check` module in `Distribution/src/install/` calling `double("two")` passed `npm run --silent lint -- --authored` and `npm run --silent typecheck:dashboard`. |
| The compiler can reject a wrong call there. | `npx tsc --noEmit --allowJs --checkJs --module nodenext --moduleResolution nodenext --target es2023 --types node --skipLibCheck` on that module reported TS2345. The same run reported 9 diagnostics in `open-dough-payload-bytes.mjs` and 91 across the four hook modules, so slice 1 clears the copier and scopes the hook modules out. Slice 1 repeats the rejection on the real operation and test caller. |
| The decisions to move have one caller. | `assert_safe_destination_root`, `assert_no_managed_collision`, `destination_has_managed_skill`, `write_certified_records` and `report_incomplete_install` are referenced only by `open-dough-platform.sh` and `open-dough-install-payload.sh`. `OPEN_DOUGH_INSTALL_FAULT` is read only by `open-dough-install-payload.sh` and set only by `update-reports-replacement-failure.sh`. `payload_bytes_run` also serves `managed_payload_unchanged` and `Distribution/tests/helpers/payload-bytes.bash`, so its match path stays. |
| Other suites run the real `install.sh`. | `product-backlog-native-checks.sh`, `test-entry-rules-standalone.test.mjs`, `workspace-publication-startup-claim-cases.mjs` and `one-shot-refinement-test-fixtures.mjs` install the current source. The dashboard's `taggedInstallation.ts` runs a tagged archive's own installer and is unaffected. Slices 2 and 4 run the first four. |
| Unwritable files produce the copy and record failures in CI. | `install-reports-real-copy-failure.sh` passes on main run 47464691067 using a read-only payload file and a read-only `VERSION`. |

## Ordered slices

### 1. Check the byte copier's contract statically

Type: Structure
Status: done

Export match and copy-then-match from `open-dough-payload-bytes.mjs` with
checked inputs and a result that names the outcome (matched, different, write
failed, unreadable). Keep the command line and its exit codes. Add the scoped
no-emit check and run it from the normal verification path. This enables
slice 2, whose operation imports the copier.

Proof: existing behavior stays green through
`compare-payload.sh` and `install-reports-real-copy-failure.sh`. Pass a wrong
argument type and return an unknown outcome in a scratch edit, observe both
diagnostics, restore and rerun.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/installation/compare-payload.sh \
  Distribution/tests/installation/install-reports-real-copy-failure.sh
```

### 2. Decide each root's action on a small real release

Type: Behavior
Status: done

Given a small release and a two-root target, the checked operation returns
install for an empty root, skip for a current one, replace under force or
replace-verified, and a refusal naming `--force` for an edited, partial or
unrecorded managed installation. `install_payload` consumes that plan and
still performs the writes.

Proof: Node cases build the release and target with the `makeMe` builder and
call the operation. A client edit in the Claude root refuses with both roots
byte-identical. A current installation skips and keeps managed mtimes. A
missing reference file refuses. Force replaces managed bytes and keeps a
`LOCAL.md` sidecar, an unrelated skill and `.planning/open-dough.json`.
Break the refuse branch in a scratch edit and observe the edited-root case
fail before retiring `Distribution/tests/installation/install.sh` scenarios
3–9, `install-repeat-force-public-payload.sh` and scenario 4 of
`install-all-tools.sh`. Keep `install.sh` scenarios 1, 2 and 10 until their
owners move. Run the other suites that install the current source.

### 3. Refuse an unsafe destination before any write

Type: Behavior
Status: done

Given a symlinked skill root or parent, a regular file at a managed skill
directory, or a symlink at a managed directory or file, the operation refuses
for ordinary and forced requests with the existing messages, before either
root changes.

Proof: Node cases plant each entry in a private target and compare the target
and the outside directory before and after. Remove the collision check in a
scratch edit and observe the forced case fail. Then retire
`install-refuses-unsafe-topology.sh` and scenario 9 of `install-all-tools.sh`.

### 4. Certify only a verified copy

Type: Behavior
Status: done

The operation performs each root's copy through the byte copier, verifies the
written bytes and writes `SOURCE` and `VERSION` only afterwards. A failed
copy, a byte difference or an unwritable record reports the incomplete
installation and leaves the previous records. The shell copy, its `cp` and
`cmp` fallback and `OPEN_DOUGH_INSTALL_FAULT` are removed.

Proof: Node cases make the second payload file read-only and observe the
earlier file replaced, the later one untouched and both records unchanged. A
read-only `VERSION` keeps both records. A fresh destination holding only a
read-only `VERSION` gains no `SOURCE`. Certify before verifying in a scratch
edit and observe the copy-failure case fail. Then retire
`install-reports-real-copy-failure.sh` and
`update-reports-replacement-failure.sh`. Run the remaining
`Distribution/tests/installation/` files and the other suites that install
the current source, since every install now passes through the operation.

## Execution complete

Product advice: keep the four existing installation follow-up stories in their
current order. The checked payload operation now protects direct installs,
and the release/update and hook boundaries retain their public checks.

## Verification and measurement

Use the [shared timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).
Before slice 2, time the files this plan retires under one runner and worker
count: `install.sh`, `install-repeat-force-public-payload.sh`,
`install-refuses-unsafe-topology.sh`, `install-reports-real-copy-failure.sh`
and `update-reports-replacement-failure.sh` (36.0 s in run 47464691067), and
`install-all-tools.sh` (27.4 s). After slice 4, repeat under comparable load
and report Node case count, median, p95, maximum, cases over 100 ms with what
each pays for, file startup and full family elapsed. Count scenarios before
and after so merged names cannot pass as a saving. Compare retained CI file
totals with that run and report a missing hosted sample as pending.

Focused proof for slices 2–4, with Bash 5 on `PATH`:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/installation/*.sh Distribution/tests/installation/*.test.mjs \
  Distribution/tests/support/product-backlog-native-checks.sh \
  Distribution/tests/support/test-entry-rules-standalone.test.mjs
```

Add the new case file, the `workspace-publication-startup` and one-shot
refinement files that install the current source, and the scoped typecheck.
The installation directory takes a few minutes: per AGENTS.md run it on AC
power under `caffeinate -s -i`. Confirm discovery of the new file with
`OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh`.

## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| A wrong request or result shape fails the static check | Slice 1 on the copier, repeated on the operation in slice 2 |
| Edited installation refuses with both roots unchanged; current one skips with mtimes kept | Slice 2 |
| Force restores managed bytes and keeps sidecars, unrelated skills and configuration | Slice 2 |
| Unsafe root or managed path refuses before any write | Slice 3 |
| Failed copy or record write never certifies the new version | Slice 4 |
| Each retired variant has a surviving case that failed under a deliberate fault | Slices 2, 3 and 4 |
| Family timing meets the shared criteria | Verification and measurement, after slice 4 |

## Concern evidence

Slice-plan refinement was not needed: the story was resplit before planning,
and the four slices each own one decision with its own proof. Slices 2 and 4
each port shell and retire files; if either passes 15 active minutes, split
it at the retirement. This review found no other slice-specific concern.

## Execution

Story Branch Mode, Yumi-chan, publisher `dashboard-territory.local-open-dough`.
Execution checkout `/Users/terryyin/git/open-dough/.worktrees/verify-installation-and-update-rules-on-small-re`,
branch `codex/verify-installation-and-update-rules-on-small-re`, integration checkout
`/Users/terryyin/git/open-dough`, target `origin/main`. Established start
`21c91487bfdfb889e195fe7d17a60a90ffda9977`, Take accepted on trunk and
story branch at `2762405333404d34db58c0044a426faf25ad51df`.
GitHub Actions `ci.yml` push observer for the story branch, coordinator
`yumi-984`, directory `/tmp/dough-ci-501/watch-OPAgTs`, PID 74883,
session 77484, cell g102:12. Trunk Take CI unobserved.

The [verification record](verification.md) holds the original 33.14 s baseline,
scenario counts, compiler counterexamples and focused commands. Slice 1
proved CLI compatibility and the checked byte copier. Slice 2 moved the
root decisions into the checked planner.

## Story obligations

### G1. Pass both native roots in one checked request
Reported: slice 2 — "The shell still checks each root's safety before asking the planner about that root."
Story clause: "the decisions one installer run makes over both native roots"
Disposition: proved by slice 3: s3-public-probe.mjs observed one Bash 3.2 planner invocation with both ordered roots and refusal before either root changed.

### G2. Exercise writes directly in the fast cases
Reported: slice 2 — "The small-release skip, refusal and force cases still launch the public shell entry to observe its writes."
Story clause: "fast, specific feedback when an installer change could overwrite a client edit"
Disposition: proved by slice 4: install-payload.test.mjs and installation-destinations.test.mjs call installPayload with both real roots and inspect their bytes, modes, mtimes and per-root results.

### G3. Preserve the unreadable installation record diagnostic
Reported: slice 2 — "For a mode-000 SOURCE the original installer prints the path and Permission denied before the ordinary refusal. The candidate omits that diagnostic."
Story clause: "keeps its options, output and exit codes"
Disposition: proved by slice 2: the unreadable SOURCE and VERSION cases and s2-g3-public.mjs compared exit status, stdout and stderr with the original public installer under ordinary and verified replacement.
