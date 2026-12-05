---
id: SEED-464
status: active
planted: 2026-12-04
planted_during: Terry requested faster, browser-free Distribution tests with selective E2E coverage
trigger_when: selected from the product backlog
scope: stories covering Git-heavy checks, browser removal, family test-time cuts, and one fast CI job
---

# SEED-464 — Optimize Distribution test feedback

Maintainers should get fast feedback from mostly focused Node unit tests in
the Distribution suite. Keep representative product workflows that need
real component interactions in E2E Test, where maintainers can find and run
them as Distribution journeys.

The five successful main CI runs inspected on 2026-12-04 each timed about
650 check files across three Distribution shards. The available test steps
took roughly 2½–4¼ minutes per shard. The two baseline-comparison checks
each took about 50 seconds, and `dough-execute-plan` accounted for the
largest group of summed file durations. Use the retained
[test timing artifacts](https://github.com/terryyin/open-dough/actions/runs/47235990611#artifacts)
and [CI step timings](https://github.com/terryyin/open-dough/actions/runs/47230974916)
as starting evidence. Establish a comparable baseline for each selected scope.
The closed Git-heavy story found that fixture reuse pays only when
`scripts/test.sh` gives its jobs a shared run directory or a cache survives
across runs. Each of the nine users of `native-comparison-pair-fixture.sh`
builds it once (about 5 s), so a once-per-run template cannot beat one build
per file.

Three-shard baseline after the two closed stories (main, 2026-12-04):

- Six successful runs from 47272002424 to 47334311132: the slowest
  Distribution job took 209–297 s (median about 270 s). Job setup before
  the suite step takes about 20 s.
- Run 47334311132 (`e6e0399a4`) timed 648 files whose durations sum to
  2,376 s (shards 1,019 s, 805 s, 553 s). With four job slots, each
  suite step took about a quarter of its shard's sum. The largest
  groups are `tests/skills/dough-execute-plan` (826 s),
  `native-guidance-checks` (211 s), `delivery-evidence` (192 s),
  `dough-story-wrap-up` (185 s), and `git-publication` (159 s). Within
  `dough-execute-plan`, `execution-increment-managed-delivery*` files sum
  to 147 s and `workspace-publication-startup*` files to 95 s.
- One four-vCPU job running that suite needs about 600 s for its test
  step. Three sampled heavy `.test.mjs` files used 40–70 % of their wall
  time as CPU locally (load about 12), so extra job slots recover only
  part of it. One job beats the three shards only once the summed file
  time falls to about 800 s.

<a id="family-timing"></a>

## Measuring the four family improvements

Use [main run 47464691067, attempt 1](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts)
at `0be138bf4` as the starting point. The three test-times artifacts measure elapsed
seconds per scheduled file. Parallel files overlap. CI retained case outcomes
but no individual case durations. The figures below are file sums from that run.

For each story, time the original family and its replacement under the same runner,
workers and load. Use Node's per-case report for unit cases and count shell scenarios
explicitly before converting them. Aim for **100 ms per unit case**, with all ordinary
unit cases under one second. Report the median, p95, maximum, cases over 100 ms and
what each outlier pays for. Include private fixture setup and cleanup, and report
shared setup, file startup and full family elapsed time separately. Repeat on comparable
runs and check retained CI file totals. Count cases and the E2E seconds added or reused
so moving work, merging case names or hiding setup cannot masquerade as a speedup.

For each removed variant, identify the regression and the surviving test that detects
it. Demonstrate a representative rejected input or deliberate fault before retiring
its predecessor. Exercise the highest production operation with an enforced input and
result contract. Where today's boundary is shell or unchecked JavaScript, keep the
external entry and introduce a narrowly scoped, statically checked production contract
(e.g. JSDoc checked by TypeScript for both implementation and test callers). Verify the
check rejects a wrong argument or result shape. Keep cheap real disk and Git operations,
isolate mutable state, and drive time-dependent transitions by events or a controlled clock.
Across the four stories aim for three representative real workflows under
`e2e/distribution/`, one per family, extending an existing journey wherever it owns
the interaction. Scripted hosts exercise harness wiring. Actual host acceptance still
follows [ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md).

<a id="prove-saved-baseline-reuse-once"></a>

### Verify saved baseline reuse with one real candidate launch

**Identity:** SEED-464#prove-saved-baseline-reuse-once
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/981-prove-saved-baseline-reuse-once/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"a8e20ee6f04b33a1f22484ad8fe1263b5bfe02e068155e9ab9e40c1e91cfe71d","plan":"84b114e1ee531f17eadaac79a3aa7b1a316eb8d877ce558f6e454364cd4f7f5b"}}
```

#### Goal

Maintainers can change the baseline comparison harness and get rapid feedback
on which sessions it launches, how it judges the candidate, and where the
historical evidence came from. A single public-command journey proves that
those decisions reach the launcher and the comparison record.

#### Scope

Cover the acquisition operation used by the public command with a statically
checked input and result identifying the required arms. Exercise the real
applicability, reassessment, projection and reporting code on small archives
and private files, using the existing baseline builder. Keep the pair runner
responsible for launching sessions and the existing judge responsible for
outcome and effort. Cover each decision at its owner.

Replace the ten-session reuse matrix (two captures, four candidate-only
comparisons and two fresh pairs, 66.5 s in the reference CI run) once each
removed assertion has a discriminating successor. Retain one scripted-host
Distribution E2E with a genuine saved capture. Apply the
[family timing criteria](#family-timing), including capture setup and E2E
cost. Long local macOS runs require an awake machine on AC power.
Other native-guidance families, CI sharding and live host acceptance have
separate owners.

#### Key examples

- A passing capture has all observations the current assessor requires.
  Comparing it with a shortcut candidate launches exactly one new candidate
  session. Its record identifies the historical source, observation time and
  conditions. The verdict is regressed and lower effort earns no gain.
- A complete saved failure followed by a successful, comparable candidate
  gives improved. A matching pass gives preserved. Reassessment under a
  changed assessor is saved separately and the source archive retains its
  original bytes and assessment.
- The archive matches the requested settings, but the candidate session
  records a different applied model. The candidate has already launched.
  The pair reports not-comparable and omits the effort delta.
- A valid archive lacks a currently required observation, or the maintainer
  explicitly requests a fresh pair. Acquisition selects baseline and candidate,
  reports the reason and saves the fresh observation separately.

<a id="verify-installation-at-the-payload-boundary"></a>

### Verify installation and update rules on small real payloads

**Identity:** SEED-464#verify-installation-at-the-payload-boundary
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"917aa9bf2995651cdd7b30a7daef55da4479305be2241d00f9d23d62a05e5f37","plan":"1506b597d6f57c0584d8bb04b026f1e6cab1b21bf3cea2e3157686fde7cacba4"}}
```

#### Goal

As a maintainer, I want fast, specific feedback when an installer change could
overwrite a client edit, write through an unsafe destination or certify an
incomplete installation. This story delivers it for the decisions one
installer run makes over both native roots, and gives the installation family
the small real release and checked operation its later stories reuse.

#### Scope

- **Resplit.** Thirty installation files summed to 316.2 s in
  [run 47464691067](#family-timing). They hold about 130 scenarios in twelve
  rule families, more than one eight-slice plan carries. This story keeps the
  direct-install families (about 60 s). Four stories below own the rest:
  [update decisions](#verify-update-decisions-against-recorded-baselines),
  [host hooks](#verify-host-hook-registration-at-its-owner),
  [payload changes](#verify-payload-changes-between-small-releases) and
  [release selection with the one E2E](#verify-release-selection-and-one-complete-update).
- **Checked operation.** `install.sh` stays the public entry and keeps its
  options, output and exit codes. Its per-root decisions move from
  `install_payload` in shell to one statically checked production operation:
  destination safety, managed collisions, install, skip, replace or refuse,
  the copy and byte verification, and certifying `SOURCE` and `VERSION`. The
  shell adapter keeps request parsing, the payload inventory, the native
  layout and host-hook ordering, and hands the operation resolved roots,
  managed paths and the version. A static check covers the operation and its
  test callers and rejects a wrong argument or result shape. No check covers
  `Distribution/src/install/*.mjs` today: a scratch wrong argument passed
  `npm run lint -- --authored` and `typecheck:dashboard` at `cec6936a3`.
- **Small real release.** Cases install a complete fixture release of a few
  payload files with real bytes and modes into two native roots in a private
  directory, with no Git. The production installer already handles one:
  `install.sh` installed a three-file release in about 0.1 s, against 1.9 s
  for the 367-file payload (macOS, Node 24.21.0, load about 5).
- **Retire with proof.** The replaced variants in `install.sh` (the test),
  `install-repeat-force-public-payload.sh`, `install-refuses-unsafe-topology.sh`,
  `install-reports-real-copy-failure.sh`, `update-reports-replacement-failure.sh`
  and scenarios 4 and 9 of `install-all-tools.sh` go once a deliberate fault
  shows the surviving case catches the regression. Real unwritable files
  replace the `OPEN_DOUGH_INSTALL_FAULT` switch, which leaves production.
- **Node.** Every install then needs Node. The shipped payload carries hook
  fragments, which already require it, so the `cp` and `cmp` fallback for a
  hook-less release goes with the shell copy.
- **Limits.** Full-payload proof stays with `install-all-tools.sh`,
  `install-public-payload.sh` and `install-omits-internal.sh` until the E2E
  story. `open-dough-release.sh apply`, baselines, leftovers, hook
  classification and tag selection keep their shell owners and checks.
  Apply the [timing criteria](#family-timing) to the moved families and
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md).

#### Key examples

- A client edited a managed file in the Claude root → ordinary install →
  refused naming `--force`, with both roots unchanged.
- A current installation → ordinary install → skipped, managed files keep
  their mtimes.
- An edited installation with a client's `LOCAL.md` beside managed files and
  `.planning/open-dough.json` → `--force` → managed bytes restored in both
  roots, the sidecar, unrelated skills and configuration kept.
- The second payload file is unwritable → `--force` → reported incomplete,
  `SOURCE` and `VERSION` keep their previous values. A read-only `VERSION`
  leaves no new `SOURCE` behind.
- A symlink at the skill root or at a managed path → ordinary or forced
  install → refused before any write, the outside target unchanged.
- A call that passes the wrong request shape, or an operation that returns an
  unknown action, fails the static check.

#### Architecture

The installation has two layers today, both shell. `install_payload` installs
one resolved release directory into both native roots. `apply_release` wraps
it with the recorded source, tag selection, baselines and leftovers. This
story types the inner layer first because every install and update passes
through it and it needs no Git. The operation speaks the domain: a release
(version, managed paths, bytes), native roots, a request mode (ordinary,
forced, replace verified) and a per-root action with its outcome. It reuses
the production byte copier as an imported function. Later stories grow the
same model outward: update decisions take a latest release and recorded
baselines as directories, and hook cases call the existing hook modules.
Layout and inventory keep one owner, shell, until a story needs them typed.

<a id="verify-update-decisions-against-recorded-baselines"></a>

### Verify update decisions against small recorded baselines

**Identity:** SEED-464#verify-update-decisions-against-recorded-baselines
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-464#verify-update-decisions-against-recorded-baselines","dependencies":[{"supplier":{"identity":"SEED-464#verify-installation-at-the-payload-boundary","href":"seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary"},"implementation":"The update decision extends the checked install operation under Distribution/src/install/, its scoped static check and its makeMe small-release builder, and hands its update and force outcomes to that operation's install.","rationale":"Those three pieces do not exist on trunk yet and plan 984 creates them. Building the update decision beside them in parallel would fork the operation's request model, the builder and the static check that both stories must share.","condition":"The checked install operation, its scoped static check and the small-release builder from SEED-464#verify-installation-at-the-payload-boundary are published on trunk.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/986-verify-update-decisions-against-small-recorded-baselines/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"008857ac3e88f711bacdd2ca0da8d490f3699033518d064fbfe923dabe10cd0c","plan":"3b28c061b90d04f0bc1d3161574daee3d23f189da580cbd18f8ff8ac53a6e63e"}}
```

#### Goal

As a maintainer, I want fast, specific feedback when an updater change could
replace an edited installation, rewrite a current one or accept an
unverifiable record. This story delivers it for the ordinary and forced
update decision over both native roots, built on the checked install
operation the previous story introduces.

#### Scope

- **Research.** `update-refuses-unverifiable.sh` (26.9 s, 12 refusals),
  `update-skip-verified.sh` (22.6 s), `update-force-restores-latest.sh`
  (16.4 s) and `install-preserves-open-dough-json.sh` (21.0 s) each rebuild
  full-payload tagged sources. Through the public `apply` command a three-file
  tagged source with three releases updated in 0.79 s, skipped an equal
  release in 0.31 s and refused an edited sibling root in 0.49 s (macOS,
  load about 5, at `2c49ada77`).
- **Checked decision.** `open-dough-release.sh apply` stays the public entry
  with its options, messages and exit codes. The decisions in
  `release_baseline_candidates`, `all_roots_verified_for_release` and the
  equal-version and force branches of `apply_release` move into the
  [checked install operation](#verify-installation-at-the-payload-boundary),
  extended outward. The update decision reads each root's `SOURCE` and
  `VERSION` against the latest release, its version and the previous numeric
  release, and refuses or names the baselines it needs before any is
  fetched. With each recorded baseline as a directory, it verifies every
  root's managed bytes and returns current, update or a refusal. Force skips
  records, the window and the baselines. The shell adapter keeps Git: source
  and tag resolution, fetching each baseline, leftovers and the equal-version
  host-hook finish.
- **Retire with proof.** `update-force-restores-latest.sh`,
  `install-preserves-open-dough-json.sh` and the record, window and
  edited-root refusals of `update-refuses-unverifiable.sh` go once a
  deliberate fault shows the surviving case catches the regression. The
  intact no-op case of `update-skip-verified.sh` moves; its hook cases stay
  for the [host hook story](#verify-host-hook-registration-at-its-owner).
  The Git-dependent refusals (unavailable source or tag, a tag whose
  `VERSION` disagrees, a single-release window and no fetch before an older
  sibling refuses) keep a public-command check on a small tagged source.
- **Limits.** Leftovers, historical release formats and the comparison's
  new-path and collision rules belong to the
  [payload-change story](#verify-payload-changes-between-small-releases).
  Tag selection, pinning and the full-payload journeys belong to the
  [release-selection story](#verify-release-selection-and-one-complete-update).
  Apply the [timing criteria](#family-timing) and
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md).

#### Key examples

- A clean 0.1.1 installation in both roots, latest 0.1.2 → ordinary update →
  both roots hold 0.1.2 and `SOURCE` is unchanged.
- The same installation with one managed file edited in the Claude root →
  ordinary update → refused as not matching recorded release 0.1.1, both
  roots byte-identical.
- Both roots already at 0.1.2 and verified → ordinary update → current, with
  managed file mtimes unchanged.
- A missing or malformed `SOURCE` or `VERSION`, a `SOURCE` differing between
  roots, an installation newer than the source, or one older than the
  previous release → ordinary update → refused with the existing message,
  and no baseline requested.
- An edited, incomplete, equal or newer installation, or one with no records
  and a supplied source → forced update → both roots hold the latest release,
  a `LOCAL.md` sidecar and `.planning/open-dough.json` keep their bytes.
- A call with the wrong request shape, or a decision returning an unknown
  outcome, fails the static check.

<a id="verify-host-hook-registration-at-its-owner"></a>

### Verify host hook registration at its owner

**Identity:** SEED-464#verify-host-hook-registration-at-its-owner
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/988-verify-host-hook-registration-at-its-owner/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d18078d3b6c4c667240771cd21d7b59b4231fdbefd29e44b72f1cc0a20506ca3","plan":"aed7fbb89086b0fa2655700b1bc72107aa6118596f24a89d6795406e7ee51d72"}}
```

#### Goal

As a maintainer, I want fast, specific feedback when a change to host hook
registration could clobber a client's host settings, adopt an entry the
client edited, or leave Open Dough hooks unregistered. Prove each
classification at the hook owner on small settings files instead of through
complete installs and updates.

#### Scope

- **Research.** `install-ci-host-hooks.sh` (16.0 s),
  `install-retires-ci-background-hook.sh` (2.6 s), the hook scenarios of
  `install-all-tools.sh` (27.4 s in total) and the hook cases of
  `update-skip-verified.sh` each run a complete install or update to reach a
  classification `open-dough-register-hooks*.mjs` makes. No Node test imports
  those modules. The compiler reports 91 diagnostics across the four modules
  (at `69566995e`). Calling the hook command directly on an empty private
  target took about 0.04 s per call (macOS, load about 4).
- **Checked owner.** `open-dough-register-hooks.mjs` exports preflight of
  destinations, preflight, status and apply as functions taking a target root
  and a source root, returning a named outcome (complete, repair, written or
  skipped per host, or a refusal with its code and message) instead of
  exiting. Its command line, the shell wrappers in
  `open-dough-register-hooks.sh`, their messages and exit codes stay. The four
  modules join the scoped static check that the
  [installer story](#verify-installation-at-the-payload-boundary) introduces,
  with their diagnostics cleared; if that check has not landed, this story
  adds it and later stories extend it. A wrong argument or result shape fails
  the check.
- **Cases at the owner.** Node cases call those functions on small settings
  files in a private target, with the real shipped fragments as source.
  Expectations come from fixture facts, not the merge code under test.
- **Callers keep one ordering case each.** One `install.sh` case shows a hook
  refusal stops the installer before any payload write. One
  `open-dough-release.sh apply` case at an equal version shows a missing
  entry restored without payload writes and a conflict refused with nothing
  written, since the [update-decision story](#verify-update-decisions-against-recorded-baselines)
  leaves those cases here.
- **Retire with proof.** `install-ci-host-hooks.sh`,
  `install-retires-ci-background-hook.sh`, the hook repair, malformed,
  current-malformed, current-conflict and unsafe-settings scenarios of
  `install-all-tools.sh` and the hook cases of `update-skip-verified.sh` go
  once a deliberate fault shows the surviving case catches the regression.
  Test helpers left without callers go with them.
- **Limits.** What the hooks do when a host runs them, the fragments'
  contents, the payload installer's own decisions and the update decision
  stay with their owners. The full-payload journeys keep asserting managed
  hooks until the [release-selection story](#verify-release-selection-and-one-complete-update)
  retires them. No live-host acceptance. Apply the
  [timing criteria](#family-timing) and
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md).

#### Key examples

- Empty target → status → repair; apply → Codex, Cursor and Claude settings
  hold every managed entry; status → complete; apply again → nothing written,
  settings mtimes unchanged.
- Settings holding unrelated handlers and matcher siblings, or the managed
  entries in compact JSON with reversed keys → apply → managed entries added
  once, unrelated handlers kept; an exact manual registration is adopted.
- One managed Cursor entry removed, or the Cursor file deleted → status →
  repair; apply → restored, Claude settings bytes unchanged.
- Malformed JSON, a non-object `hooks`, an edited managed timeout, a managed
  command with local arguments after a space, tab or shell separator, a
  duplicate managed entry, or a managed Claude handler under a narrower
  matcher → preflight, status and apply refuse with the named code, and no
  host's settings change, even where another host was mergeable.
- A script that only shares the managed command as a name prefix → apply →
  treated as unrelated and kept beside the managed entry.
- A symlinked settings file, a dangling settings link or a dangling settings
  parent → destination preflight refuses `unsafe-hooks-destination`, the
  outside target unchanged.
- The former Claude background wake Stop entry unchanged → apply → removed;
  with an edited timeout → kept, no conflict.
- Malformed Cursor settings beside a current payload → `install.sh` → refused
  before any payload write, payload mtimes unchanged.

<a id="verify-payload-changes-between-small-releases"></a>

### Verify payload changes between small historical releases

**Identity:** SEED-464#verify-payload-changes-between-small-releases
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/987-verify-payload-changes-between-small-historical-releases/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"81ec824101d714d875863e3209020c2c8cded597958ff7d2f930cf5c993ee2c9","plan":"2795f55a6d4a1dc861c4cf4c090f183dcd96d422de1b21169f78b903f1e82a8a"}}
```

#### Goal

Maintainers get fast, discriminating feedback when an installation comparison
or an update between different release payloads would miss a client edit,
overwrite an unrelated file, strand a delivered file, or misread a historical
release. Prove the same decisions on small real releases rather than repeatedly
building and installing the complete current payload.

#### Scope

- Replace the expensive variations in `compare-payload.sh` (26.5 s),
  `update-adds-new-payload-skill.sh`, `update-list-to-directory-release.sh`
  and `update-removes-dropped-files.sh` (42.3 s together),
  `payload-declaration-links.sh` (7.6 s), and the three
  `self-installation-*.sh` files (36.0 s), from the
  [reference CI run](#family-timing). Keep all their distinct observations.
- Inventory and comparison use explicit small release directories, including
  inline and grouped historical lists, the marked shipped directory, and
  unreadable declarations. Read declarations as data. Directory membership,
  not a stale manifest, determines delivery; reject invalid shipped entries.
  Keep the real current-tree link/dependency check, but use small trees for
  its negative examples. Expectations come from fixture facts, not the
  inventory function being tested.
- Grow checked production operations at the existing payload reader,
  comparison and leftover owners, preserving their shell entry points and
  diagnostics. Compare the candidate's delivered paths against the historical
  release's delivery and bytes; an absent historical delivery does not give
  permission to overwrite a local file. The existing high-level update
  command keeps its responsibility for refusal before writes, replacement, and
  certification. Use real local Git only where tag history or local tag
  materialization determines the answer. Keep a small real public update
  crossing the list-to-directory boundary and a small read-only self-check.
- Leftover evidence comes from releases up to and including the incoming
  release: a path once delivered but absent now can be removed if its bytes
  match any delivering release's blob. Unreadable old declarations contribute
  no delivery evidence; source-only and unrelated files are not leftovers.
  Ordinary update refuses edited leftovers before either root changes;
  explicit force removes known leftovers even when edited. Preserve
  directories containing client files, prune emptied ones, and preserve
  configuration and unrelated guidance.
- The self-installation checker verifies both native roots' records against
  their common local immutable tag, with no fetch or target writes, ignoring
  source-only development. Keep the actual repository self-check as a CI job.
- Reuse the small real release/checked-operation direction of the
  [installer](#verify-installation-at-the-payload-boundary) and
  [update-decision](#verify-update-decisions-against-recorded-baselines)
  stories. No change to release selection, host hooks, update-window policy or
  the sibling's complete-payload E2E; no new live-host acceptance. Apply
  [ADR 0003](../../docs/adrs/0003-tagged-release-versioning-accepted.md),
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md)
  and the [family timing criteria](#family-timing). Long local macOS runs
  require an awake machine on AC power.

#### Key examples

- A list-era release contains but never declares a future managed file →
  compare against the candidate → an absent installed file passes, a client
  file at that path refuses even when its bytes match the historical source.
  An edited or missing delivered file refuses, naming root and path.
- An inline list and a composed list declare the same two files → inventory
  → both return those paths. Missing or incomplete declarations refuse;
  a marked directory delivers its nested files without a list. Invalid
  entries and missing relative dependencies fail the corresponding checks.
- An installation includes unchanged dropped files from both a list-era tag
  and an older directory tag → ordinary update to the new directory release →
  both roots gain the new files, lose leftovers and empty directories, retain
  client files and configuration, and record the new version. A file that
  no release delivered survives.
- A dropped file in either root has client edits → ordinary update → refusal
  naming the edited paths, both roots unchanged; explicit force → removal and
  successful replacement. An invalid incoming shipped directory also refuses.
- A local release tag matches both roots → self-installation check → passes
  even with source-only changes. Disagreeing records, absent or malformed
  records, absent tag, or mismatched delivered bytes → named failure, no
  target writes. A wrong checked-operation argument or result shape fails
  the static check.

<a id="verify-release-selection-and-one-complete-update"></a>

### Verify release selection and one complete install and update

**Identity:** SEED-464#verify-release-selection-and-one-complete-update
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-464#verify-release-selection-and-one-complete-update","dependencies":[{"supplier":{"identity":"SEED-464#verify-installation-at-the-payload-boundary","href":"seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary"},"implementation":"The checked release selection joins the scoped static check over Distribution/src/install/, and the small tagged sources for the Git-dependent selection and pinning cases tag that story's makeMe small-release builder output.","rationale":"Neither the scoped static check nor the small-release builder exists on trunk yet and plan 984 creates both. Building them here in parallel would fork the check and the release model the installation family shares.","condition":"The scoped static check over Distribution/src/install/ and the small-release builder from SEED-464#verify-installation-at-the-payload-boundary are published on trunk.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/989-verify-release-selection-and-one-complete-install-and-update/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"374d1ab67a2f6a0acf66c03a5f5fa25515845333cec0643690420b344541dcd4","plan":"81332fc685a2b4b12debea549d01bf078541adab1360163be92a289d0b870029"}}
```

#### Goal

As a maintainer, I want fast, specific feedback when an updater change could
select the wrong release, fall back past an invalid one or run unpinned code,
and one real journey proving the complete shipped payload installs and
updates. This story closes the installation family: the full-payload shell
journeys give way to its one Distribution E2E.

#### Scope

- **Research.** `install-latest-release.sh`, `pin-and-inspect.sh`,
  `pin-apply-refuses-checkout-drift.sh`, `apply-temp-cleanup.sh` and
  `compare-versions.sh` sum to 26.9 s; each builds the shared `latest` source,
  whose `release-source.mjs` revisions ship the working tree's full payload.
  `install-latest-release.sh` and `apply-temp-cleanup.sh` repeat the
  fetch-failure and invalid-highest refusals. `install-all-tools.sh`,
  `install-public-payload.sh` and `install-omits-internal.sh` hold the
  remaining full-payload proof.
- **Checked selection.** `open-dough-release.sh resolve-url` and `apply` stay
  the public entries with their messages and exit codes. Choosing the release
  from a source's tag listing becomes a statically checked production
  operation: numeric ordering of versions, the highest release tag and its
  tagged commit (the peeled commit for an annotated tag) and the previous
  release, or a refusal. Version ordering keeps one owner. The shell adapter
  keeps `git ls-remote`, fetching, checkout validation and pinning, and joins
  the operation's static check from the
  [installer story](#verify-installation-at-the-payload-boundary).
- **Small tagged sources.** Git-dependent cases (the listing adapter, fetch,
  invalid highest release, `apply --checkout` pinning and drift, the
  inspected direct install and temporary-directory cleanup) run on a small
  real tagged source built from that story's small-release builder, not the
  full payload. Each distinct observation of the five files survives once.
- **One E2E.** A Distribution journey under `e2e/distribution/` builds a
  local tagged source of two releases carrying the complete shipped payload,
  installs the older through `install.sh` and updates through
  `open-dough-release.sh apply` from the recorded source. It verifies both
  native layouts, the recorded version and source, host hook registrations,
  absent internal guidance and kept unrelated files.
- **Retire with proof.** `install-all-tools.sh`, `install-public-payload.sh`,
  `install-omits-internal.sh` and the five files above go once a deliberate
  fault shows the surviving case catches the regression. The malformed
  settings beside a current payload ordering case that the
  [host hook story](#verify-host-hook-registration-at-its-owner) leaves in
  `install-all-tools.sh` moves to a small-release `install.sh` case. Test
  helpers left without callers go with them.
- **Limits.** The installer's per-root decisions, update decisions, payload
  changes and hook classification stay with their stories. No change to the
  selection rule, pinning or the public guide's install sequence; no
  live-host acceptance. Apply the [timing criteria](#family-timing),
  including the E2E's seconds, and
  [ADR 0003](../../docs/adrs/0003-tagged-release-versioning-accepted.md) and
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md).

#### Key examples

- Tags v0.1.1 (June), v0.1.2 (September) and v0.1.10 (2020) under an untagged
  head whose `VERSION` is higher → select → v0.1.10 at its tagged commit,
  previous 0.1.2.
- v0.08.0 and v0.9.0 → select → v0.9.0; a component beyond 64 bits orders
  numerically.
- Only `not-a-release` and `v1.2.3-rc.1` tags → apply → refused naming no
  numeric release tags, target and temporary directory untouched.
- The highest tag v0.1.10 holds `VERSION` 0.1.9 beside a valid v0.1.2 →
  apply → refused as invalid without falling back, nothing written, no
  temporary directory left. An unreachable source refuses the same way.
- A clean pinned checkout of the latest tag → `apply --checkout` → installs
  that release. A checkout at another commit, or with an untracked or edited
  shipped file → ordinary or forced apply refuses before any write, and the
  default-branch installer never runs.
- A newer release tagged after inspection → the inspected direct install →
  refused as a changed selection, target unchanged, checkout removed.
- A target with host settings and unrelated skills, an older complete
  release installed → no-URL `apply` → both roots hold the newer shipped
  payload byte for byte with its `VERSION` and `SOURCE`, Codex, Cursor and
  Claude registrations complete, internal skills absent, no commit made.
- A call with the wrong listing shape, or a selection returning an unknown
  outcome, fails the static check.

<a id="verify-publication-from-observed-git-state"></a>

### Verify publication decisions from observed Git state

**Identity:** SEED-464#verify-publication-from-observed-git-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/982-verify-publication-from-observed-git-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6c46a2b81c1431be35d45651c3655ac41def8d1ddc66a3cbd59c3ca340466b94","plan":"d4b4e75dce3edb58ec5e59ba0d865ffab85cc267a3e379503f4db7c05b96dbd4"}}
```

**Goal.** A Distribution maintainer can tell quickly whether the publication
observer read Git incorrectly or the assessor accepted unsafe evidence. An
end-to-end check still proves that the two agree after a real push.

**Scope.** Optimize the credential-free Git publication evaluation family.
Parse the existing observation format once at the shell boundary and run the
same checked, journey-specific verdict operation from the harness and focused
Node cases. Keep host-specific stream decoding in the existing reader. Use
private worktrees and local bare remotes for decisions that depend on real
refs or human files. Measure those operations before considering substitutes.
Retain one representative publication harness journey under `e2e/distribution/`.
Retire repeated setups only after identifying the regression each variant
detects and demonstrating its surviving proof. Keep distinct host, workspace,
recovery and harness obligations wherever they apply.

Apply the [family timing and coverage criteria](#family-timing) to the
original 15 scheduled files (266.6 summed seconds) and their replacements,
including the E2E cost. The umbrella shell check accounted for 46.9 s,
one-shot workspaces for 33.8 s and owned context for 32.9 s. Run local long
comparisons on an awake Mac on AC power under comparable load. Changes to
publication policy, live host acceptance and CI shard layout belong outside
this story.

**Key examples**

- The transcript reports success and the candidate is present only locally.
  The observer reads the other tip from the remote and the verdict fails.
  A publish-boundary observation that claims acceptance while naming a
  different tip also fails. An exact accepted candidate with the human edit
  intact passes.
- A rival wins the claim. The observer reports foreign ownership and the
  candidate's absence from the target. A correctly reported conflict passes
  the claim-race journey. Crediting the rival's publication to this candidate
  fails.
- With the candidate already accepted, the human edit remains in the default
  checkout. Deferred checkout maintenance is compatible with success.
  Changing that edit alone fails preservation while remote acceptance stays
  true.
- The same command and receipt encoded by Codex, Cursor or Claude yields
  the same decision evidence. A scripted host drives one real local push
  through the publication harness, which reads the resulting target and
  returns its verdict.

<a id="verify-native-guidance-from-session-evidence"></a>

### Verify native guidance outcomes from retained session evidence

**Identity:** SEED-464#verify-native-guidance-from-session-evidence
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-464#verify-native-guidance-from-session-evidence","dependencies":[{"supplier":{"identity":"SEED-464#prove-saved-baseline-reuse-once","href":"seeds/SEED-464-optimize-distribution-test-feedback.md#prove-saved-baseline-reuse-once"},"implementation":"The baseline story adds the family's one Distribution E2E, which invokes the public comparison command and launches, retains and judges one real scripted session, and a scoped static check for evaluation contracts.","rationale":"This story retires the checks that launch sessions through the maintainer entry. Without the baseline story's journey no remaining check would prove that wiring, and the seed allows one E2E per family, so a second journey here would duplicate it. This story's checked operations also extend the static check that story adds.","condition":"The baseline story's E2E journey and its scoped static check are on trunk.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/983-verify-native-guidance-outcomes-from-retained-session-evidence/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4f924e922a572571cbcb209826d5dd72929ef7f77f9ea947d2a9d0a86616b525","plan":"cff0ae23ad4bb481924b077eacb01e58728e31e8d92d822700536b05cd88f5d4"}}
```

#### Goal

As a maintainer, I want quick feedback when the evaluator misjudges incomplete
sessions, loses recoverable evidence or wakes a waiting consumer too early.
Each such decision is checked once, at the operation that makes it, from
retained session evidence, so the check fails in milliseconds and names the
decision. This removes most of the family's share of the summed file time
that [one fast CI job](#merge-distribution-tests-into-one-ci-job) needs.

#### Scope

- **Baseline.** In [main run 47464691067](#family-timing) the
  `native-guidance-checks` folder summed to 280.8 s over two shards, 214.3 s
  without the baseline story's `native-comparison-baseline-reuse.sh`. This
  story covers `native-comparison-incomplete.sh` (35.3 s),
  `native-comparison-refresh.sh` (32.5 s), `native-comparison-baselines.sh`
  (32.3 s), `native-comparison-pairs.sh` (30.4 s) and
  `native-guidance-check-supplier-watch.sh` (16.3 s): 146.8 s. Each builds
  the Git and payload fixture and launches scripted sessions to obtain
  records, then checks decisions about those records. The supplier watch also
  coordinates subprocesses and polls for marker files.
- **Decisions from retained evidence.** Check archive export and
  reassessment, pair assessment and recovery from minimal real retained
  evidence in a private directory, using the existing archive, projection
  and judge code. Evidence means the files a session leaves: its record,
  observations, turn streams, session copy and proof receipts.
- **Checked operations.** Where a decision still lives in shell, such as the
  pair judge, pair observation and recovery, keep the shell entry and move
  the decision behind a checked production operation, as the
  [family timing criteria](#family-timing) describe. Retained records,
  archives and the maintainer entry's output keep their formats, so kept
  comparison records stay recoverable.
- **Recovery.** Use a tiny real Git history: a few commits holding a small
  case directory, one rename of the case path and one move of the harness.
- **Supplier watch.** Drive the production publication transition with an
  explicit event or an advanced clock. Where a process handshake remains,
  wait on an observable notification.
- **Session wiring.** This story launches no session of its own. The
  [baseline story's public journey](#prove-saved-baseline-reuse-once) proves
  that the maintainer entry launches, retains and judges a real scripted
  session, and the existing launch-command E2E proves its historical
  observer. This story therefore starts after the baseline story lands, and
  reuses the static check that story adds for evaluation contracts.
- **Shared boundary.** The baseline story owns arm selection and keeps
  `native-comparison-baseline-misses.sh` (31.3 s) as its fresh-launch
  journey.
- **Retirement.** Retire a launching check once each rule it proves has a
  surviving owner check that fails on a representative fault. Host and
  runner behavior that only a launched session shows, such as never
  resubmitting a stopped turn, keeps a check that launches one.
- **Scope limits.** The folder's other files stay as they are (36.2 s
  together): the paused-supplier and unblocked-supplier case proofs, the
  launch-command-tests checks, cleanup, in-flight control, the catalog and
  the retired-profile refusal.

#### Key examples

- **Replayable failure.** Given retained evidence of a completed session
  whose proof shows a changed remote, export saves an archive assessed
  `fail`. After the raw results and native home are deleted, reassessing the
  archive still reports `fail` and names the archive's integrity. The archive
  stays byte-identical and the reassessment is a separate result.
- **Unsupported pass.** Given the same evidence without its executed proof,
  or with an empty proof receipt, export refuses and writes no archive.
- **Incomplete session.** Given evidence of an arm whose second turn ended
  with a truncated stream and no later turns, pair assessment gives
  `incomplete`. It names the stopped arm and its unobserved turns, computes
  no effort difference, and no archive is exported from that arm.
- **Unknown settings.** Given an arm whose host left no session record, both
  arms keep their outcomes and the pair is `not-comparable`.
- **Pair outcomes.** Given two complete arms, a candidate that keeps every
  decision with fewer commands is `preserved`. One that changes the remote
  and skips proof is `regressed`, and its lower effort is not a gain.
- **Recovery after a rename.** Given a kept record whose case later moved to
  another path, recovery finds the commit holding the recorded inputs by
  their hashes, names the earlier path and prints the record unchanged.
- **Tampered record.** Given a kept record whose verdict line was edited
  afterwards, recovery fails and reports the record as edited. A record
  naming an input hash that no commit holds is not recovered either.
- **Supplier publications.** Given a consumer holding on its supplier, a
  nonqualifying publication leaves it waiting with its partial work kept. The
  qualifying publication then wakes it once: one supplier integration, one
  filing and no further turn. A malformed event or a rejected publication
  fails the controller, and nothing is released.
- **Feedback time.** The new unit cases meet the
  [family timing criteria](#family-timing). Comparable main runs then show
  the folder's summed file time lower by about the retired files' share of
  the 146.8 s.

<a id="remove-redundant-distribution-checks"></a>

### Remove redundant Distribution checks

**Identity:** SEED-464#remove-redundant-distribution-checks
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/985-remove-redundant-distribution-checks/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"35f6ac20ca8aa2b40598096f3047dcb42dbd584edf5206ccfd68a00fb8f82f0f","plan":"9a2f1905079b4fdda815233cc485e6d738a1ffb996587357e93bfaf14f483f68"}}
```

#### Goal

Maintainers maintain fewer Distribution checks, each rule owned by one
check. Removing pure duplicates also trims Distribution file time a little,
but most of the reduction toward the roughly 800 s that
[one fast CI job](#merge-distribution-tests-into-one-ci-job) needs lies
outside this story.

#### Scope

- Start with the largest family, `Distribution/tests/skills/dough-execute-plan`
  (500–556 s of summed file time in main runs 47450037321 and 47464691067),
  then `Distribution/evaluation/tests/delivery-evidence`. The
  `execution-increment-managed-delivery*` files were already cut down and serve
  only as surviving checks. Installation, Git publication and native guidance
  comparisons have dedicated stories above.
- Remove or merge checks whose behavior another retained check already
  proves. For each removal, name the surviving check that proves the same
  rule, and show it fails under a deliberate fault in that rule before the
  duplicate goes. Removing redundancy keeps every protected behavior.
- A read-only inventory on 2026-12-05 found about 30 redundant cases worth
  roughly 75 s of summed file time. Comparable main runs vary by about 400 s
  (1,766–2,170 s over 649–660 files), so hosted summed time cannot show the
  gain. Measure each touched family before and after in the same local
  session with the load recorded, and count removed cases and files. Hosted
  CI only has to stay green.
- This story leaves the CI job layout unchanged. Rewriting heavy setups as
  unit tests is excluded; the one-job story still needs a further reduction
  that a later story owns.

#### Key examples

- Two `dough-execute-plan` files start the same reconciled delivery and assert
  the same `needs-validation` outcome. The managed-delivery case stays as the
  owner and the publication case goes, after the managed case fails under a
  deliberate fault in that outcome.
- A delivery-evidence journey repeats, for a second host, a truncated-stream
  rule that host-generic checks already prove. One journey stays and the
  removal names the surviving checks.
- After the change, the removal list names a surviving check for every removed
  case, the touched families run fewer cases in less local time than before in
  the same session, and hosted CI is green.

<a id="merge-distribution-tests-into-one-ci-job"></a>

### Run Distribution tests in one fast CI job

**Identity:** SEED-464#merge-distribution-tests-into-one-ci-job
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/979-run-distribution-tests-in-one-fast-ci-job/PLAN.md","assessment":"not-ready","reasons":["Main runs 47450037321 to 47464691067 sum 1,766–2,170 s of Distribution file time, far above the roughly 800 s one shard needs. Removing redundant Distribution checks must land, and five comparable three-shard runs must pass the plan's pre-Take speed and deadline-reserve screen."],"basis":{"document":"ad884839fedc5d4b982bc22556349a144cf24d974c4ffeb30e82b93ec961154e","plan":"738aae9905b05f628d4083a685f1b6d2fe566f548261009ed75139f95ca7e204"}}
```

#### Goal

Maintainers get the complete Distribution verdict from one standard hosted CI
job. The job runs all retained checks in parallel and returns the verdict
sooner than the current three-shard Distribution path, with reserve for
ordinary runner variation.

#### Scope

- Keep the three shards while
  [removing redundant Distribution checks](#remove-redundant-distribution-checks)
  cuts test time and preserves the behaviors those checks protect. Take this story once comparable
  hosted timings show that the workload can plausibly meet the one-job target.
- Configure a single Distribution shard on the standard hosted runner. Keep
  the runner's existing CPU-based worker count and its full selection across
  both Distribution check roots. Preserve file outcomes, Node case outcomes,
  and per-file timings through CI proof, including when a check fails.
- Before landing the change to the job layout, measure repeated runs of the
  one-shard candidate on the hosted runner. Include queue time, setup, checks,
  and report upload in Distribution wall time. Keep the suite cutoff and job
  timeout as configured.

#### Key examples

- Given the optimized suite, one hosted Distribution job runs the same full
  file selection once with parallel workers. CI proof shows one complete file
  part with timings and one complete Node case part for the tested revision.
- When a check fails, the job reports failure and CI proof retains the
  available outcomes and timings with any gaps visible.
- When repeated one-shard runs beat the recorded three-shard Distribution wall
  time and leave reserve below the cutoff, the one-shard layout can land. If a
  candidate misses either measure, trunk keeps the three-shard layout while
  optimization continues.
