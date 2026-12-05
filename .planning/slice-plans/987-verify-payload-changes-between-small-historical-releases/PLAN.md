# Verify payload changes between small historical releases

**Identity:** SEED-464#verify-payload-changes-between-small-releases

**Source:** [Verify payload changes between small historical releases](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-payload-changes-between-small-releases)

## Goal and boundaries

Give Distribution maintainers fast, discriminating feedback on reading old and
current payloads, comparison with an installed baseline, identifying and
removing dropped files from release history, updating between payload formats,
and self-installation checking. Replace repeated complete-release setup,
not coverage. The eight original files total about 112.4 s in the
[reference CI run](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).
Keep the public shell commands and observable results, real filesystem
operations, real Git where delivery depends on history, and the actual
current-tree dependency and self-installation checks. Release selection,
general update decision policy, host hooks and the full-payload E2E stay
with their respective stories.

## Current decisions

- **One release inventory.** PFE traced `read_release_payload` and
  `read_managed_files_declaration` to install, compare, history, release
  fixtures and the dependency check. Extract checked reader operations at
  that owner, not another test-only inventory. Preserve the shell functions
  as thin adapters, including historical declaration composition and
  data-only reading. Git tree evidence is related delivery data, not an
  installed-file inventory. A marked directory uses its actual nested files;
  a historical list uses that tag's declaration. Preserve the existing
  invalid-entry refusals and diagnostics. Do not modify old release tags.
- **One comparison.** `managed_payload_unchanged` in
  `open-dough-release-version.sh` already selects current delivered paths,
  then looks up historical delivery and matches bytes. Expose that decision
  with explicit candidate release directory, historical release directory
  and native skill root, returning match, mismatch with path, or an
  unreadable release result. Reuse the byte matcher at
  `open-dough-payload-bytes.mjs`; if its export from
  [plan 984](https://github.com/terryyin/open-dough/blob/ee4f29c94104fdd11254f34969e085534dfcceee/.planning/slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md)
  is not yet present, expose it there without a competing implementation.
  Keep the shell command's implicit candidate source and existing messages.
- **History and removal.** `open-dough-release-leftovers.sh` owns both
  gathering Git delivery evidence and consuming that evidence to classify
  and remove files. Keep the real filtered Git fetch/tree/blob route; expose
  checked operations for delivered path/blob facts, classification and
  removal at their owner. Current-release paths never become leftovers.
  Preserve the per-root refusal before install and cleanup after successful
  install; force with unavailable history keeps its existing warning and
  performs no speculative deletion. Do not introduce another release record.
- **Fixtures and static check.** The existing MakeMe release/repository
  model (`Distribution/tests/support/releaseTestData.mjs`,
  `revision-release-files.mjs`, `repository-fixture.mjs`) currently copies
  the full working-tree payload in every release. Extend its explicit small
  payload facts and reuse any delivered small-release builder from plan 984.
  Existing full-release consumers keep their present default. Generate
  declarations and expected installed files from fixture facts, never
  `read_release_payload` for the inventory under test; this addresses the
  shared-expectation weakness recorded in
  [ProjectFindings.md (DD-636)](../../../ProjectFindings.md#dd-636).
  No new test support wrappers. Scope the no-emit Node contract check to
  changed operations and test callers, extending the existing scoped
  verification if either sibling has delivered it; do not import unrelated
  hook modules into that check. Run it through the normal verification path.
- **No blocking story dependency.** Plan 984 and the update-decision sibling
  work on adjacent responsibilities. Inspect their landed operations at
  execution start; reuse/extend the same owner where delivered, otherwise
  extract only the reader, matcher and record contracts this story needs.
  The observed small shell route already succeeds without either change;
  shared code does not require waiting. Leave general update decisions to
  their owner and reconcile shared edits through integration.
- Keep system Bash 3.2 public adapters compatible; the Distribution test
  runner uses Bash 5. Node is required by the current shipped hook-bearing
  payload; use the same checked Node operation direction as the installer
  story, not a second shell decision path. No real host integrations change.
- Follow [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  (fast feedback, coherent owners),
  [ADR 0003](../../../docs/adrs/0003-tagged-release-versioning-accepted.md)
  (immutable tags and directory/historical declaration distinction),
  [ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md)
  (whole payload, refusal, force and preservation), and
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  (deterministic proof at the affected boundary).
  Follow North Star
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  via production operations and data builders only, and
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the Distribution Node runner remains browser-free. Apply
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  writing/changing tests per AGENTS.md; no browser tests here.
- Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  for each slice and repair. Format authored changes before lint/proof.
  Retain only actual, affected proof.

## Decisive premises

Preparation at `ef929cb47` (2026-12-05, macOS, Node 24.21.0,
load about 4.6). Scratch release directories were private and removed.
The small observation used the **same** installer/release modules copied
unchanged into the small source, so the comparator's implicit self-root
inventory was small too; calling the full checkout's helper with only a
small historical fixture would not exercise that condition.

| Premise | Consuming observation and result |
| --- | --- |
| Real historical releases and roots need not have the full payload. | Python temporary directory with current install modules; a two-file inline list release (`dough-update/SKILL.md`, `legacy/SKILL.md`) tagged v0.1.1; current directory marker, changed core and new skill, tagged v0.1.2. `bash source/install.sh --target client --source file://source --platform codex` (at v0.1.1) installed both roots in 0.101 s. `bash source/Distribution/src/install/open-dough-release.sh compare-payload client/.agents/skills/dough-update old` accepted in 0.052 s. |
| Actual Git history determines dropped-file behavior even for two tiny tags. | With the above source, `bash source/Distribution/src/install/open-dough-release.sh apply --target client --platform codex` refused with the edited Claude legacy path and old shared-root version (0.768 s). Restoring that legacy file's bytes then running the same command installed v0.1.2, named and removed the legacy path in both roots, and added the new skill (0.742 s). No Git stub. The original `update-removes-dropped-files.sh` covers older-than-baseline and mixed history variants in reference CI; slice 4 preserves these with explicit tag facts. |
| A tiny local source can also own its self-check. | In that tagged source installed into itself via `bash source/install.sh --target source --source file://source --platform codex`, a copy of the unchanged `scripts/check-self-installation.sh` ran `bash source/scripts/check-self-installation.sh source` (0.171 s, pass). Changing Claude VERSION to 0.1.1 returned the disagreement with both paths/versions (0.037 s). The source's actual tag archive, not HEAD, supplied evidence. |
| Focused existing shell proof is selectable. | `PATH=/opt/homebrew/bin:$PATH OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh` with the eight exact original paths printed eight shell jobs. The execution must repeat discovery for replacement files and any moved selector before retiring old proof. |
| Existing assertions establish the variants to preserve. | [Reference main run 47464691067](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing), and the eight shell files listed in the seed. Ran `PATH=/opt/homebrew/bin:$PATH caffeinate -s -i /opt/homebrew/bin/bash Distribution/tests/installation/payload-declaration-links.sh` at ef929cb47: exit 0, covering the grouped data comparison with system Bash and the full shipped links. The selection defect in DD-636 was discriminated by the directory-only reference in the public list-to-directory update; keep that independent fact visible even as the old case retires. |
| Static check can enforce this module family. | Plan 984 decisive premises at `cec6936a3`: normal lint and dashboard check did not reject a wrong install-module argument; explicit no-emit checked-JS TypeScript did. Scope the check to the new imports and test callers and demonstrate wrong argument/result rejection in slice 1 and at later contracts; no claim those contracts already exist. |

## Execution context

- Story Branch Mode; identity `SEED-464#verify-payload-changes-between-small-releases`; publisher `dashboard-territory.local-open-dough`; agent Kaoru-chan.
- Workspace `/Users/terryyin/git/open-dough/.worktrees/verify-payload-changes-between-small-historical`; branch `codex/verify-payload-changes-between-small-historical`; target `origin/main`; starting revision `bb352adf49b83bd8e5d469b07b58fd0141f4d5cc`; accepted claim/candidate `a84c33400471adce9797e7113f7064944819bb75` on the story branch.
- Locked native npm, browser and check stages and dashboard typecheck passed on 2026-12-05 (Node 24.21.0, Chromium 158.0.8127.18). No second Take.
- GitHub Actions workflow `ci.yml` (CI, ID 351271804); Codex observer coordinator `kaoru-4933e65b`, target story branch, directory `/tmp/dough-ci-501/watch-LNgKs0`, PID 9602, command session 44391, yielded cell g112:19. Claim trunk CI unobserved by this observer.
- No explicit overrun replanning grant. Keep ordinary in-scope refinements; no scope change.

## Baseline measurement

2026-12-05, local macOS, AC and awake under caffeinate, Node 24.21.0,
Bash 5 first on PATH, 4 slots, load 5.10/4.14/3.85 at launch.
Concurrent installer-sibling focused checks observed; not an exclusive host.
One run of the exact eight-file baseline command below passed; file timing
sum 147.2 s, observed time span about 41 s (log creation to timing file).
Retained timing at `proof/baseline-times.tsv`. Local values are not hosted improvements.
Reconsider heavy proof if power/host load or competing proof changes.

| File | Seconds | Original command/reader scenarios |
| --- | ---: | ---: |
| compare-payload.sh | 21.1 | 16 |
| payload-declaration-links.sh | 5.3 | 11 |
| update-adds-new-payload-skill.sh | 14.0 | 3 |
| update-list-to-directory-release.sh | 14.5 | 3 |
| update-removes-dropped-files.sh | 15.1 | 3 |
| self-installation-baseline.sh | 26.3 | 4 |
| self-installation-source-records.sh | 21.0 | 4 |
| self-installation-version-records.sh | 29.9 | 6 |

Counts are public observations, not assertion counts; the link suite includes
grouped reader invocations (Bash 5 and system Bash), malformed refusals, and
current/scratch link checks. No E2E added at baseline.

## Ordered slices

### 1. Read historical lists as data on small releases

Type: Behavior
Status: done

Given explicit release facts with a few files, the production declaration
reader gives the same paths for inline and composed historical lists, refuses
unreadable/malformed or incomplete declarations, and never evaluates installer
commands. Grow the existing release data builder only as needed to express
small trees without copying the complete payload. Expose a checked production
reader with a release/installer input and paths-or-failure result; keep the
shell entry/dialect and diagnostic contract used by inventory and history.

Proof: Node cases use the actual files and independent expected paths
from the facts, retaining all malformed-composition cases in
`payload-declaration-links.sh` and missing/malformed comparisons in
`compare-payload.sh`. Show that dropping an appended path or accepting
incomplete data fails the successor; restore before retiring the declaration
variants. Prove bad argument and bad result shape are rejected by the scoped
typecheck, then restore and rerun. Run the shell reader/link check with Bash 5, including its system Bash 3.2 historical-reader invocation.

Slice 1 implementation proof (2026-12-05, base a84c33400):
`open-dough-payload-declaration.mjs:readManagedFilesDeclaration` returns
read paths or unreadable diagnostic; the shell function has one Node call.
The small release builder's `payload` facts are exact independent source
bytes; full fixture defaults unchanged. Scoped `typecheck:distribution`
checks the new operation, its test callers and narrow release factory;
the CI lint job runs it alongside dashboard typecheck.

- Eleven cases in `payload-declaration.test.mjs` passed (0.2 s file,
  4.652 ms median, 35.748 ms p95/max, none >100 ms; 35.748 ms case
  includes Bash/Node alias adapter). 82.955 ms summed case duration;
  file startup/runner/teardown accounts for the remaining time. Per-case
  setup uses private real files, no Git; no E2E added.
- Three scratch reader faults each failed the successor: omitted appended
  path, accepted unfinished inline/fragment, ignored fragment failure.
  Wrong caller type and wrong result failed TS2345/TS2322; restored all.
  A real tagged install initially failed on macOS /var alias; new deterministic
  alias adapter regression failed before canonical direct-entry fix.
- Broad 39/39 runtime jobs passed (all 31 installation jobs, named runner
  and native checks, repository-release/revision-files, CI lint and
  acquisition checks). Following type-only parameter correction, final
  focused reader/link/compare and both repository checks plus both
  typechecks passed. Discovery includes the new Node file and retained shell
  link and self-install jobs; current-tree full link closure retained.
- Focused command: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/installation/payload-declaration.test.mjs Distribution/tests/installation/payload-declaration-links.sh Distribution/tests/installation/compare-payload.sh Distribution/tests/support/repository-release.test.mjs Distribution/tests/support/repository-revision-files.test.mjs && npm run --silent typecheck:distribution && npm run --silent typecheck:dashboard`.
  Full command/result records and variant map in checkout Git evidence
  `s1-return.md`, `s1-broad-alias-fixed-outcomes.tsv`,
  `s1-final-focused.log.run.json`, and `s1-scratch-*.log.run.json`.
- Retired shell variants in `payload-declaration-links.sh` after red proof:
  grouped one-line list → literal paths case; missing fragment → missing
  composition case; incomplete fragment → incomplete composition case;
  command-bearing fragment → refuses commands and absent sentinel case.
  Appended path omission and ignored fragment failures discriminate these.
  Native grouped Bash 5/system Bash 3.2 parity and current-tree link
  scenarios remain; compare CLI missing/malformed remains until slice 3.
- Independent refactor renamed private fixture helper shippedPaths to
  workingTreePaths to distinguish checkout-derived and explicit files;
  reader and both repository fixture tests, authored lint and scoped
  typecheck passed. No remaining candidate or gap.
- Plan 984's sibling branch uses same `typecheck:distribution`,
  `Distribution/tsconfig.json` and `releaseMakeMe.mjs` names but is not
  landed; do not duplicate them after integration. The config's file set
  and shared factory must reconcile with accepted incoming sibling work.

**CI repair and installer sibling reconciliation**

Published slice 1 at 7b873092825a00d685f82a8c914a3d3b10a62ace, attached
to the same observer. CI attempt [47522626652/1](https://github.com/terryyin/open-dough/actions/runs/47522626652)
failed Distribution Tests 3/3 on the four native fixture identities omitting
the new declaration .mjs. Paused slice 2 after its terminal local proof
(7.4 active minutes used, 7.6 remaining); managed stash receipt
`/var/folders/65/16p4k5qj42qg7l46k2j0nhj40000gn/T/dough-ci-repair-stash-iPATyY/record.json`
holds OID f0c41d64c71d16ef4a3bdf7307934fe2f6a8101f.

One diagnosis round (1.1 min) reproduced the exact owner:
`git_publication_installer_input_hash_lines` enumerated only tracked shell
files plus two fixed Node import roots. Repair (2.0 active min) enumerates
all tracked installer inputs, hashes non-Node inputs and uses the existing
import closure on every installer .mjs. Red identity test and green identity,
native-evidence-identity, native-admission-reuse tests passed, including a
private staged future Node module and transitive companion, changed bytes
and missing companion refusal. Run records in Git evidence
`ci-fixture-identity-{before,after}.log.run.json`, report
`ci-fixture-identity-return.md`; no test change necessary.

While paused, sibling plan 984 landed at integration 44bcf4a9d, closure
207fbb99b, then trunk 95aa61cbd recorded its fulfilled prerequisites.
Source freshness amended only archived sibling links; absorbed. Sibling
changed the shared matcher, install operation, native release factory,
typecheck config and pinned helper discovery. Reconcile at this boundary:
one shared `releaseMakeMe.mjs` with both getters; union scoped files;
one CI typecheck step, and pin inspection dynamically lists every module
in the tag (supersedes this story's one-path addition). All tracked native
fixture identity selection includes the new installation CLI and declaration
reader. Use sibling's exported `matchPayload` and destination/records
owners in later slices, not a second implementation. Existing explicit
small payload facts remain independent; integrate both compatible changes
rather than overwriting either side. No story scope change.

Independent CI repair refactor found no candidate; no new edits. Completed
attempt inventory confirms the sole failed job was the identity check.
Combined sibling/repair validation passed 37/37 selected runner jobs
(all installation files, repository fixture checks, CI lint step guard,
three native identity checks, actual current-tree self-installation) plus
both typechecks and private future-module proof. Exact evidence
merge-combined.log and merge-combined-outcomes.tsv in checkout Git evidence.
Long macOS validation was on AC with caffeinate, four slots; initial
load 4.62/4.89/5.18 rose to ~23 during shared work, so not timing evidence.
Selective format passed, only config whitespace changed. The merge
retains the published prefix and current trunk's release guidance.
Merge/repair published at 14c186318a62696b2730d8c44ef903d7134c0850,
observer reused. Managed stash applied; one pin-inspection overlap
resolved to dynamic tag discovery, scoped config contains both owners,
other restored files byte-verified against stash. Drop receipt confirmed
only f0c41d64c71d16ef4a3bdf7307934fe2f6a8101f retired; slice 2 resumed.

### 2. Read a directory release and check its dependencies

Type: Behavior
Status: done

Given a marked small release, inventory returns its complete shipped file set
including nested references, not Proposed or test material. Invalid directory
entries still fail with the offending path. Extend the same checked reader
at the inventory owner; preserve the separate pinned-drift Git check.

Proof: small real directory cases with independently enumerated expected paths;
cover the existing invalid-entry cases at the reader and keep the public
invalid incoming release assertion until slice 6. A scratch omission of a
nested reference fails the inventory case. In the current link check keep
one real whole shipped-tree link closure pass (it is a product invariant);
make its missing-link, resolved-link, multiple-links-per-line and nonexecuted
installer counterexamples operate on small explicit trees without a full
copy. No new production link parser solely to test the test. Run
`payload-declaration-links.sh`, `release-source-preflight.sh`,
`install-public-payload.sh`, and `pin-apply-refuses-checkout-drift.sh`
with the changed inventory.

Slice 2 implementation proof:
`open-dough-payload-inventory.mjs:readReleasePayload/readShippedDirectory`
returns complete sorted real directory paths or typed issues, and delegates
list formats to slice 1's reader. Same shell functions render diagnostic
strings with native %q; successful transport requires final delimiter,
no partial result. Exact marker and pinned Git-drift/tree owners remain.
Directory source read errors refuse, not return a partial list.

- `payload-inventory.test.mjs` 17 cases: independent actual nested list,
  Proposed and empty-dir exclusions, list-vs-marker and preflight,
  test/spec/fixture names and fixture-dir descendants, accepted guidance,
  symlink, line-break and leading-dash path, FIFO, missing/symlinked root,
  Bash 3.2 alias and invalid diagnostic/empty output. Small explicit
  MakeMe payload; case median 6.946 ms, p95/max 42.136 ms, none >100 ms,
  file 0.3 s. Retained timing not full-family comparison.
- Scratch omit nested walk failed four cases; checked wrong result and
  argument rejected TS2322/TS2345; restored and byte-verified.
  Same assertions as predecessor for missing/resolved/multiple link
  targets and installer not executed, now tiny actual directory fixtures;
  real current-tree link closure and native grouped Bash parity retained.
  Preflight's real source check and all invalid/valid CLI variants retained;
  scratch fixtures no longer copy entire payload. Invalid inbound
  update remains until slice 6.
- Initial 40/40 broad checks and both typechecks passed; following CI
  pause/sibling integration, 43/43 current checks and both typechecks plus
  discovery passed (191.986 s combined). Includes actual current-tree
  self-installation, new sibling installation Node cases, list/directory
  tagged calls, dynamic pin inspection, native identity tests, fixture
  and checked-runner consumers. Native fixture Git membership probe
  verifies both new reader modules byte-identically. Scratch and reader
  cases unchanged across stash/merge; no repetition needed.
- Logs `s2-return.md`, `s2-reconciled-proof.log.run.json`,
  `s2-reconciled-outcomes.tsv`, `s2-native-input-membership.log`
  in Git evidence; final focused reader/link/preflight/install/pin
  commands as prescribed, scoped typecheck. Both actual installed
  source and archive callers pass. Link shell file 2.1 s and preflight
  0.4 s observed before merge; no comparable improvement claim.
- Independent refactor extracted one checked installer-local
  open-dough-cli-entry.mjs: isDirectEntry for inventory, declaration
  and matcher; retains matcher direct URL and alias logic and inert imports.
  Focused ten checks (reader, preflight, compare, install-payload,
  certification, pin, native fixture identity, self-check), authored lint
  and both typechecks passed. No other candidate/gap.
  Formatter surfaced ShellCheck SC2249; default unknown diagnostic now
  refuses, existing adapter/inventory/link/preflight focused proof renewed.
- Marker shell adapter now starts Node for each history tag; reassess
  that repeated work at the named history owner in slice 4, using same
  read operation and real filtered Git route, not a second decision path.

### 3. Compare delivered paths against historical bytes

Type: Behavior
Status: done

Given candidate and historical directories and an installed native skill root,
the checked comparator accepts unchanged delivered bytes and an absent new
path, refuses edited/missing files or a client file at a newly managed path
(even if the historical tree contained it but withheld it). Unreadable
historical inventory refuses. Report root/path and preserve the target; the
public `compare-payload` shell and ordinary update baseline proof call the
same comparison operation. Use the real byte matcher and no Git.

Proof: Node cases replace `compare-payload.sh`'s two-root, directory/list,
new/withheld and mismatch variants, counting their assertions. Preserve
the public command smoke on a small candidate source (or retain one original
CLI case until slice 6); explicit candidate input must not accidentally
substitute the historical set. Scratch-ignore the withheld-path collision
and the changed/missing byte comparison in turn and observe successor
failures before retirement. Run the baseline consumers
`update-refuses-unverifiable.sh`, `update-skip-verified.sh`,
`update-adds-new-payload-skill.sh`, and self-installation baseline proof.

Slice 3 implementation proof:
- Checked `open-dough-payload-comparison.mjs:compareReleasePayload`
  selects candidate paths, reads historical declared membership, and
  compares real historical bytes with shared matchPayload in candidate
  order. Different with path or unreadable with typed issues; no Git/writes.
  Shell compare and ordinary baseline share single operation, preserve
  implicit candidate source, exact root/path/unsafe/unreadable messages
  and Bash 3.2. Shared issue NUL encoding and Bash rendering, no parallel
  diagnostic decision. Byte matcher's public contract unchanged.
- 17 Node cases, 22 direct + 4 real CLI invocations, independent explicit
  small releases and both-root snapshots (paths, bytes, modes, mtimes,
  unrelated content). Grouped/inline/directory comparisons, historical
  byte changes/missing path, withheld source-only collision, missing
  historical file/absent new path, malformed/missing declaration, invalid
  directory, first candidate-order mismatch; actual copied tiny candidate
  command matches/refuses with exact diagnostics. No Git, no E2E added.
  Isolated file 0.5s: median 16.33ms, p95/max 190.64ms (four real Bash
  CLI calls), one >100ms, 16 ordinary unit cases max 23.58ms.
- Retired `compare-payload.sh` only after scratch ignoring withheld
  collision failed both direct and public command successor; scratch
  skipping delivered mismatches failed grouped/inline/directory, missing
  file/root/dir and ordering cases. All restored. Bad argument/result
  rejected TS2345/TS2322 then restored. Retired variants mapped in
  `s3-return.md` in Git evidence (16 old CLI invocations).
- Broad 43/43 actual installation/native identity/fixtures/current
  source/runner + both typechecks and discovery passed (111.269s);
  final five focused checks (new comparator and baseline consumers) after
  SC2312 annotation-only correction, including exact shellcheck.
  `s3-broad-proof.log.run.json`, `s3-final-focused.log.run.json`,
  `s3-final-scratch-{withheld,bytes}.log`, `s3-scratch-contract.log`.
  Discovery new Node file and actual self-installation; old shell file
  retired (no executable selectors depend on it). Existing actual
  update-adds-new and self-check baseline remain until their slices.
- Independent refactor found payload_bytes_run only fixture-owned after
  comparator moved. Relocated unchanged actual Node CLI bridge into the
  existing payload-bytes.bash fixture; actual platform operations and
  shared matcher remain. All 16 affected fixture consumers, public
  comparison and native ADR use cases passed under AC caffeinate (3
  slots, higher concurrent load); no other candidate/gap.
  Git evidence s3-refactor-outcomes.tsv. No new support wrapper.

### 4. Read delivered history from real small tags

Type: Behavior
Status: done

Given a small actual tagged repository containing an unreadable list-era tag,
a directory-era tag, a grouped list-era tag, a later list tag and current
directory tag, the existing history owner yields real path/blob delivery
facts for the tags through the incoming version only, excluding undelivered
tree entries and unreadable declarations. Keep the Git adapter's fetch and
tree/blob path, and validate the resulting delivery input in the checked
production boundary. Reuse the MakeMe repository materializer and explicit
payload facts, not the current full payload. Preserve annotated/local tag
handling and quiet filtered-fetch output.

Proof: on real tags, observe the path and blob belonging to each delivering
release, including a path dropped before the recorded baseline, and exclude
one present only in old list source. Compare expected facts independently
against the chosen fixture bytes and tag ids. A deliberately omitted
directory-tag contribution fails the new proof. Keep
`update-removes-dropped-files.sh` until slice 5; run it here to verify that
history still feeds the actual apply command. This is the real-Git exception
to the unit-time target, measured separately.

Slice 4 implementation proof:
- Checked `open-dough-release-history.mjs:readReleaseHistory` receives
  acquired numeric tags, reads real NUL Git tree records and validated
  object IDs, batch-prefetches installer then list-fragment blobs, and
  calls the shared marker/list reader in one process. Preserves filtered
  shallow Git acquisition and quiet lazy fallback, uses private declaration
  scratch; directory tags read non-symlink blobs, list tags intersect
  actual current/former source trees with their own declared paths.
  Missing/unreadable old declaration contributes none; actual Git read
  failure throws before returning any facts. No new installed record.
  Old .declared transport (path/tab/blob) remains for classifier; no
  classification change. Removes prior private marker/tree shell adapters.
- `release-history.test.mjs` real tiny MakeMe source repository, six
  releases + lightweight alias; actual system Bash acquisition selects
  exactly six eligible refs with peeled SHAs, quiet output. Independent
  11 tag/path/blob tuples from literal bytes (hash-object) observe earlier
  directory retired file, grouped former layout, changed B blobs, incoming
  paths and exclude unreadable/withheld/future. Exact adapter evidence
  bytes match same independent expected facts. Missing source acquisition,
  unacquired future read refuse. Old update-removes-dropped-files actual
  ordinary/edited/force variants unchanged and pass.
- Deliberate omit directory contribution fails exact successor; bad
  result/arg TS2322/TS2345 failed; all restored. 17/17 focused files
  including actual update, identity, inventory/import/current-tree,
  fixture tests, both typechecks, shellcheck and discovery passed
  (178.044 s wall, 3 slots, AC caffeinate, concurrent load). Git evidence
  s4-return.md, s4-focused.log.run.json/outcomes/times/cases,
  s4-scratch-directory.log and s4-scratch-contract.log.
- One deliberate real-Git exception; diagnostic sample private fixture
  506.8ms, acquisition+reader 549.8ms, reader 336.3ms. Runner initially
  rejected diagnostic stdout (case assertions passed), removed output;
  final busy combined file 3.5 s. Not comparable family timing, no E2E.
- Independent refactor removed now-orphaned private directory-format
  inventory CLI action; shared marker operation remains live. Five
  renewed inventory/declaration-links/preflight/history/compare checks
  and scoped typecheck passed under AC caffeinate, 3 slots.
  s4-refactor-outcomes.tsv, no other candidate/gap.

### 5. Classify and remove dropped delivered files

Type: Behavior
Status: done

Given incoming delivered paths, history path/blob facts and installed native
roots, the checked owner classifies existing delivered-but-dropped files by
their actual Git blob matches. Unchanged leftovers are removed and reported
after successful ordinary installation, edited ones refuse before any write
to either root. Force removes known edited and unedited leftovers, not
unrelated/source-only files; nonempty client directories remain and empty
ones are pruned. Keep current history-unavailable handling. No new update
window or hook decisions.

Proof: small real filesystem and tag facts; cases cover both native roots,
older stranded paths, edited and unchanged bytes, force, a directory with
client data, and unchanged records on refusal. Break the classifier and the
successful removal in separate scratch edits, observe corresponding failure,
restore. Keep one real small `apply` case covering refusal, forced removal,
and reporting order at the public command so a disconnected production
operation fails; then retire the full `update-removes-dropped-files.sh`
fixture variants. Independent observations include the whole target snapshot,
not just version records. Run the existing update and installation failure
proofs for the before/after ordering.

Slice 5 implementation proof:
- Checked classifier consumes incoming paths and delivered path/blob
  facts from actual history; validates shape, unique dropped order,
  regular file only, real Git hash-object in acquired repo format (any
  delivering blob matches). Read-only; actual hash/read failure refuses.
  Checked cleanup validates selected records, unedited-only or all,
  reports only removed paths, prunes empty ancestors, preserves nonempty
  client dirs. Current or unrelated/source-only paths never classified.
  Shell applies per native root before writes, after successful install
  removes known files, keeps force-unavailable warning/no speculative
  deletion. Real removal failure propagates, clears apply work root and
  refuses success even in conditional call context; not a new eligibility
  or hook decision.
- Five direct `release-leftovers.test.mjs` cases, SHA1/SHA256 actual
  Git, both native roots and exact snapshots/records/modes/mtimes,
  all six original retired wrapper paths, older stranded directory/list
  paths, two delivering blobs, edited/unedited/current/new/unrelated and
  symlink leaf, both selections, nonempty client/empty path pruning.
  Median 111.96ms, p95/max 397.31ms; 3 >100ms actual Git cases
  (381.96/397.31/111.96), pure removal 41.98ms, other 46.09ms.
- Retained `update-removes-dropped-files.sh` as tiny real tagged public
  journey (173 formatted lines), actual Bash 3.2 install/apply ordinary
  removal, before-write edited refusal both roots, force removal and
  exact report order, kept W/client dirs/config/records/nested bytes.
  Added actual conditional failure on protected dropped file (nonzero,
  file kept, no success or false removed-path report, work root cleaned).
  Full old variants mapped to direct and public successor in s5-return.md.
- Before retirement and after final successor shape, scratch accepting
  edited status and scratch skipping unedited unlink failed both direct
  and actual apply tests for intended reasons; restored. Wrong result
  and argument TS2322/TS2345 rejected restored. 14/14 affected runtime
  jobs, both typechecks passed; style-only shellcheck finding corrected
  and final focused two files/shellcheck/discovery passed.
  Git evidence s5-return.md, s5-focused.log.run.json and outcomes,
  s5-final-focused.log.run.json, s5-final-scratch-{classification,removal}
  logs, s5-scratch-contract.log, s5-case-durations.tap.
  Local AC/caffeinate, 2 slots due competing high load; no comparable
  family improvement claim, no new E2E.
- Independent refactor shares DeliveryFact (path/blob) and object-ID
  validation from history, DeliveredBlob adds tag; classifier keeps
  transport/removal-relative-path validation. Five renewed history,
  direct cleanup, real apply, import and native identity checks plus
  scoped typecheck passed, s5-refactor-outcomes.tsv. No other gap.

### 6. Update across payload formats with the public command

Type: Behavior
Status: done

A list-era installation updates through `open-dough-release.sh apply` to a
minimal local tagged directory release: new nested files arrive, known
dropped files disappear, both records advance only on success, client
configuration and unrelated/Proposed separation hold. A previously absent
Claude root is populated; a client collision in it when present refuses both
roots. Repeat at equal version without writes. An invalid directory release
refuses. The test drives real source tags, that source's installer and the
actual current update command copied unchanged into a small candidate
source. No hook fragments or unrelated service setup.

Proof: replace repeated full fixtures in
`update-adds-new-payload-skill.sh` and `update-list-to-directory-release.sh`
with small public-command variants. Independently assert the added nested
file's bytes in both roots, prior/next SOURCE and VERSION, snapshots/mtimes
on refusal and repeat, configuration and unrelated files. Scratch omission
of nested inventory in the actual incoming installer must fail the command
journey before retiring the predecessor (DD-636). Keep this thin actual
command proof even if direct operations already pass; it does not take over
the sibling's eventual whole-payload E2E. Verify small fixtures include real
installer modules at their own tagged revisions.

Slice 6 implementation proof:
- Two existing shell subject checks now build tiny explicit MakeMe
  release-source tagged list/directory sources; fetched peeled SHA and
  actual installer module bytes diff against current checkout. Actual
  /bin/bash installer and apply run from their own tag/candidate source,
  not full checkout implicit inventory. No product edit or new E2E.
- Original 3 + 3 public scenarios retained: complete and absent Claude
  succeed; collision in present Claude refuses without changing either
  root; grouped-to-directory success with nested exact bytes and
  retired legacy/empty-dir gone, Proposed not installed; equal repeat
  whole target unchanged; invalid incoming test material refuses.
  Independent expected literal bytes and both SOURCE/VERSION records,
  configuration/other sentinels, full target paths/bytes/modes/mtimes
  on refusal and repeat. No expectation sourced from production reader.
- DD-636 scratch removed nested path in actual incoming inventory module
  copied into tagged release; observed missing directory-only nested
  reference assertion fail, restored byte-identical. Both subject
  files plus tiny dropped-file public journey 3/3, shellcheck and discovery
  passed. s6-return.md, s6-final.log.run.json and s6-final-{outcomes,times}.
  No changed checked JS contract; no repeated typecheck needed.
- One diagnostic phase timing under AC, 4 slots (2 jobs selected), load
  4.21/6.55/8.64: adds file 3.1s, formats 3.3s; source setup .534s
  adds and .534/.474s valid/invalid format; baseline install ~.09s;
  apply .431 collision/.901 complete/.825 absent, 1.034 success/
  .281 equal/.427 invalid; cleanup .098/.133s. Restored timing markers.
  Final 3-job times 6.7/7.0/9.4s, varied load not comparable family
  measurement. Retained old and new scenario counts in s6-return.md.
- Independent refactor consolidates duplicate whole-target metadata
  observations in existing snapshot_path_state ROOT --with-metadata;
  default content-only and .git exclusion unchanged. Three actual
  public journeys, existing default pin drift caller, direct exact/default
  snapshot probe, authored lint/shellcheck passed, s6-refactor-outcomes.tsv
  and probe. No new helper wrapper or production change.

### 7. Check shared self-installation records

Type: Behavior
Status: done

Given native roots in a project, the self-check verifies record agreement and
validity without target writes. Extract the checked self-check operation
at `scripts/check-self-installation.sh`'s owner, reusing record-reading and
root-layout concepts of the update-decision/installer siblings when
delivered. Use real record files and a discriminated result giving the
failing path/reason or common source/version; keep the script's public
diagnostics. Local tag resolution and comparison stay in the script until
slice 8.

Proof: small two-root targets with missing root/record, malformed VERSION,
SOURCE conflict, VERSION disagreement and trailing data with and without
newline; snapshot contents and mtimes. Replace the record scenarios in
`self-installation-source-records.sh` and
`self-installation-version-records.sh` after scratch suppression of the
disagreement check fails its successor; preserve the missing-tag scenario
until slice 8. Run the real checker once on compatible small records to
prove it consumes the operation.

Slice 7 implementation proof:
- Checked `open-dough-release-records.mjs:readInstalledRecord` owns
  actual text record shape/missing/malformed and trailing line handling.
  Bash read_record/read_source_record preserve status and diagnostic
  contract (missing VERSION empty success, SOURCE missing refusal,
  malformed status 2). Checked script-side record agreement receives
  shell's existing native destination layout, returns common version/
  source/destinations or precise refusal path/reason. Actual checker
  adapter consumes it; local tag/archive/compare stay until slice 8.
  Distinct install record certification writer/decision checks unchanged.
- 18 direct `self-installation-records.test.mjs` cases: two roots,
  common records, missing root/record, invalid VERSION/SOURCE,
  both disagreements and textual trailing data with/without newline,
  empty trailing lines, precedence, empty destinations, native shell
  reader status; full read-only snapshots. Median19.43ms, p95/max
  221.05ms (six-shell CLI case); 17 ordinary cases max51.03ms;
  file0.7s. No E2E added. No binary-record contract (Bash dialects
  diverge on embedded NUL); textual contract maintained.
- Scratch suppress VERSION disagreement failed exact successor before
  retiring source shell; bad input/result TS2345/2322 failed and restored.
  Version shell now tiny real tagged /bin/bash checker pass and exact
  disagreement, missing-tag retained until slice 8. Prior full baseline
  stays. Actual tiny checker file1s, old baseline19s concurrent.
- 21/21 affected runtime files passed incl actual tiny and full checker,
  current-tree self-check, updater callers/native identity, both
  typechecks, shellcheck/discovery (108.121s AC four slots).
  Direct precedence and empty-destination cases then renewed 18/18
  and scoped typecheck. Git evidence s7-return.md, actual literal gates,
  variant map and scratch/run records therein. All formatted previews
  <=250; no unresolved proof gaps.
- Independent refactor: no candidate; strict record reader, installer
  equality/writer, release-version selection, and platform layout have
  distinct responsibilities. Accepted proof unchanged, no extra tests.

### 8. Verify the installed bytes against the recorded local tag

Type: Behavior
Status: done

Given agreed records and a minimal Git repository, the actual read-only
checker uses the locally recorded immutable tag, not the current working
tree or remote source; reports missing tag or a delivered-byte
mismatch/candidate collision and keeps source-only development harmless.
Use the comparison operation from slice 3. Make the shell checker thin over
the shared checked operation, with real Git archive at the tag; no fetch.

Proof: small real tagged repository where both roots match despite source
changes; missing tag, drift in either root, candidate-path collision,
unchanged target snapshots. At least one public checker case runs the real
script rather than a test wrapper. Scratch selection of HEAD instead of the
recorded tag fails the source-only example; scratch bypass of comparator
fails drift. Retire remaining `self-installation-baseline.sh` and
version/source record fixtures only once their observations are accounted
for; remove the unused self-installation fixture helper, not the actual
`scripts/check-self-installation.sh` CI job. Check runner discovery and
full current-tree self-check. This closes the historical-payload family.

Slice 8 implementation proof:
- Checked `scripts/check-self-installation.mjs:checkSelfInstallation`
  uses record agreement then actual exact local tag ref/object, Git
  archive into private temp (GIT_NO_LAZY_FETCH), shared comparator
  both roots, returns match, different root/path, refusal or unreadable
  inventory. No fetch or target writes, finally temp cleanup. Bash3.2
  script keeps usage, canonical target, shell destination owner and
  shared diagnostic renderers; complete NUL result required. Private
  record-only CLI no remaining caller.
- Nine tiny actual Git/CLI cases in `self-installation-tag.test.mjs`:
  matching both roots despite unavailable SOURCE, committed/uncommitted
  development and same-name branch, drift agents/Claude, candidate-only
  collision even identical source bytes, missing recorded tag with
  branch present, actual invalid archive object, missing extractor,
  copied public Bash success/refusal/disagreement/missing-tag. Whole
  target paths/bytes/modes/mtimes/link targets incl .git unchanged,
  private temp empty. Current tag installer modules actual, independent
  expected bytes/records. Old baseline/version shell and now-unused
  fixture helper retired only after red successors; source-record
  cases remain in slice7 Node file, current actual self-check job remains.
- Scratch HEAD instead of local tag and ignored comparator both red
  against actual direct/public proof, restore; wrong arg/result
  TS2345/2322 red restored. Actual tar spawn failure exposed diagnostic
  handling, corrected optional stderr and red old TypeError observed,
  restored. 44/44 final broad gate including current actual checker,
  all installation/current-source/fixture/runner/native identity, both
  typechecks, shellcheck/discovery passed; final narrow tag/record/
  self-check + static after stderr fix passed. s8-return.md and literal
  run/variant/scratch records in Git evidence; no unresolved behavior gap.
- Nine real Git/CLI cases median431.37ms, p95/max941.96ms, all >100ms,
  file4.5s. Actual per-case tags/fixture/install/archive; phase sample
  setup381–483ms (source235–291, install128–195), checked operation
 36–133ms, Bash117–177ms, cleanup17–38ms; scratch markers restored.
  Local concurrent load not comparable baseline; no E2E added.
  Final repeated local 11-file replacement family and hosted file
  totals are completion evidence below.
- Independent refactor none — already clean. Checked tag materialization
  and temp lifecycle one owner, shared record/comparator/renderers;
  distinct complete CLI result shapes. No extra tests.

## Verification and measurement

Before changing code, time the eight original files selected below with the
same worker count, runner, and comparable load to the replacement. The
reference CI data is the file sum, not wall time. Count shell scenarios and
record per-file elapsed. Apply the seed's
[family timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing)
including median, p95, max, >100 ms outliers and setup/cleanup/startup
(including real Git where used). Aim for ordinary unit cases under one second
and 100 ms typical; report the actual long Git/CLI cases and why necessary.
Retain case counts, full family elapsed, and added/reused E2E seconds (no
new E2E in this story). Compare comparable runs and hosted CI file totals;
do not report a missing hosted sample as measured improvement.

For long local macOS checks, inspect `pmset -g ps`, load and competing work;
AGENTS.md requires awake machine on AC power under `caffeinate -s -i`.
Baseline command (Bash 5 on PATH; choose and record the same runner slots
for both samples):

```sh
npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh \
  Distribution/tests/installation/compare-payload.sh \
  Distribution/tests/installation/payload-declaration-links.sh \
  Distribution/tests/installation/update-adds-new-payload-skill.sh \
  Distribution/tests/installation/update-list-to-directory-release.sh \
  Distribution/tests/installation/update-removes-dropped-files.sh \
  Distribution/tests/installation/self-installation-baseline.sh \
  Distribution/tests/installation/self-installation-source-records.sh \
  Distribution/tests/installation/self-installation-version-records.sh
```

At each slice use `npm run --silent lint -- --authored && bash scripts/test.sh`
with the new and affected existing checks named above (carry literal composed
commands in delegation/returns), and the scoped typecheck. For replacement
tests record the actual file names and selector results; retain a table of
each retired variant, regression it catches, successor location and scratch
failure result. Run the installation directory and current-source consumers
after changing the common reader/comparator; this broad gate is justified by
every actual install and the shared release fixture model consuming them:

```sh
npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh \
  Distribution/tests/installation/*.sh Distribution/tests/installation/*.test.mjs \
  Distribution/tests/support/product-backlog-native-checks.sh \
  Distribution/tests/support/test-entry-rules-standalone.test.mjs \
  Distribution/tests/test-runner/test-runner-split.sh \
  Distribution/tests/test-runner/test-runner-bash.sh
```

The runner refuses directory arguments (observed before any check in slice 1);
expand the installation files explicitly as above in Bash.

Also run affected release-fixture consumers (search `releaseFiles`,
`declaredPayload`, `release-source.mjs`, `makeMe.aRelease` and any changed
result/selector). Confirm `OPEN_DOUGH_TEST_DIR=Distribution/tests bash
scripts/test-jobs.sh` lists each new Node/shell file and the still-owned
`scripts/check-self-installation.sh` job; update selectors and the tests README
if a file moves. Observe both the normal typecheck path and CLI imports from
a real tagged archive, including system Bash 3.2 adapters. Recheck additional
consumers of any effects introduced in execution per the
[executable proof rule](../../../.agents/skills/dough-story-refinement/references/executable-proof.md).
Hosted checks after publication retain their existing ownership.

### Final local family measurements

Same Mac, Node 24.21.0, Bash 5 first on PATH, 4 runner slots and awake
AC/caffeinate as original. Two bounded replacement samples run at
moderate loads 3.25/6.44/7.13 and 3.17/6.21/7.03 (baseline
5.10/4.14/3.85); short-term load slightly lower but long-term
higher; shared machine, not identical CPU isolation. Both pass all 11
files, each 78 Node cases and 17 retained public shell observations
(links/parity 7, add 3, format 3, removal 4). Original eight files:
147.2 summed file seconds, about 41 seconds elapsed, 50 shell command/
reader observations. Replacement: 21.3 s and 22.3 s file sum (85.5%,
84.9% lower); 7.181 s and 7.377 s wall runner. Sibling installer
operations also landed during execution, so attribution is family
before/after at the combined product boundary, not this story alone.

| Replacement file | Sample 1 s | Sample 2 s |
| --- | ---: | ---: |
| payload-declaration.test.mjs | 0.2 | 0.2 |
| payload-inventory.test.mjs | 0.3 | 0.3 |
| payload-declaration-links.sh | 1.2 | 1.2 |
| compare-payload.test.mjs | 0.6 | 0.6 |
| release-history.test.mjs | 1.5 | 1.5 |
| release-leftovers.test.mjs | 0.7 | 0.7 |
| update-adds-new-payload-skill.sh | 3.6 | 3.9 |
| update-list-to-directory-release.sh | 3.8 | 4.2 |
| update-removes-dropped-files.sh | 5.4 | 5.5 |
| self-installation-records.test.mjs | 0.5 | 0.5 |
| self-installation-tag.test.mjs | 3.5 | 3.7 |

Independent case timing via runner with separate TAP reporters, same
checkout, 3.44/5.98/6.92 load; each file run alone once (case durations
include private fixture setup/cleanup). 78 cases pass, median 16.59ms,
nearest-rank p95 416.77ms, max 1678.14ms, 14 >100ms (all real Git/CLI:
one compare public Bash case 239.56ms, one acquired-tag history
1678.14ms, SHA1/SHA256 classification 310.63/306.52ms, six-shell
record status case 301.81ms, nine tag cases 339.87–668.85ms). 64
of 78 cases <=100ms, including every ordinary unit case. Case sums 7.604s vs isolated file sums 8.4s
(~0.8s file startup/runner overhead). Real Git/CLI measurements and
private setup/cleanup phases documented at owning slices; no added
or reused E2E time, actual whole current-source link and self-check
remain separately required. Raw retained comparable file samples and
individual case timings under proof/replacement-{1,2}-times.tsv and
proof/replacement-case-times.tsv. Hosted file samples:
[baseline CI run 47464691067/1](https://github.com/terryyin/open-dough/actions/runs/47464691067)
at 0be138bf42586b2dccdee4af248400e2198e08f4 and
[final CI run 47534793189/1](https://github.com/terryyin/open-dough/actions/runs/47534793189)
at 789dee797af3870711c997bf34818f89ec7b442a confirmed successful
`ci.yml` pushes, attempt 1. Downloaded three test-times artifacts for
each, exact old 8/new 11 path membership once each; same three-shard
Distribution test selection and configured CI runner (only new check
types/paths and separate typecheck step). Original file sum 112.4s,
replacement 15.5s (86.2% lower; file sum, not elapsed parallel step).
Full current-tree self-check separately 3.0s → 0.9s, not counted in
family. Retained exact family rows proof/hosted-{baseline,replacement}-times.tsv.
This is combined before/after product evidence with concurrent installer
sibling gains, not isolated attribution. No E2E seconds added.

Completion observation: records-only 9e0b01ed1519cb3d6c9a9a2e33c9426ca072f3e5
published; old start runtime (before 0.3.122) did not identify excluded
path-only revision, timed out undiscovered with confirmed shutdown
and no unread failure; final implementation CI was success.
One managed completion recovery with current installed runtime, same
coordinator kaoru-4933e65b, new yielded cell g112:251, directory
/tmp/dough-ci-501/watch-gy24Ni, PID 3786, received verdict success
with shutdown confirmed, effectiveEvidence inherited from
789dee797 run 47534793189/1. Exclusion edges exact .planning plan-only
change under CI paths-ignore. No CI ran on 9e0b01ed itself; inherited
validation, not a claim of exact pass.

## Proof map

| Promise | Owning slices / observation |
| --- | --- |
| Inline/composed inventories, unreadable data refusal, no installer evaluation | 1, independent expected paths, public adapter |
| Directory membership, rejected entries and complete current shipped link closure | 2, small inventory and link negatives, real current tree |
| Mismatch for edited/missing/new collision, no writes | 3, checked comparator and command smoke; 6 public sibling-root refusal |
| History reflects list and directory tags including older stranded paths, not source-only contents | 4 real tag evidence, 5 public consumption |
| Removal, refusal before either root writes, force and client preservation | 5, classification plus real apply |
| Old-to-new full small payload, nested files, absent sibling, equal skip, invalid incoming refusal | 6 public command |
| Self-check record disagreements and malformed/missing records, local-tag and source-only distinction | 7–8 operations and actual checker |
| Contract check rejects wrong input/result, public adapters consume it | 1 and each changed operation |
| Retired variants discriminate the same regressions; comparable timing | Each owning slice, verification and measurement |

## Concern evidence

Slice-plan refinement was not needed: the eight slices separate inventory
formats, comparison, Git delivery evidence, removal, cross-format command
wiring, shared records and local-tag verification. The shared model is
delivered paths and historical byte evidence; no separate rules for each
fixture. Git acquisition is separated from classification because only the
former needs tag fetches, and record validation from archive comparison
because record failure must precede tag work. The public-command variants
remain small and distinct from the future complete-payload E2E. No remaining
slice-specific concern identified; execute in the recorded order and apply
the 15-active-minute sizing/escalation rule if extraction or retirement
exceeds that bound. Reinspect sibling changes at start, without treating
their completion as a prerequisite.


## Execution retrospective

Reviewed original ready plan at a84c33400 and selected seed section; all
eight planned slices done. Attributable published commits 7b8730928 (list
reader), 5b60f87e6 (directory reader), 6a96cf70e (comparison), eb31e4dbb
(history), 04d1f96bf (leftovers), 152c81c2f (tiny public updates),
1594a3b0f (records), 789dee797 (local tag checker and timing).
14c186318 reconciles sibling 984 and repairs native identity; only merge
resolution/repair attributable, not the sibling's installer commitments.
06f3eab29 is records-only syntax repair. Current tree reviewed against
sibling base 95aa61cbd, not unrelated main history.

Outcome and proof: plan's proof map satisfied by the maintained direct
operations and tests at each slice, independently asserted tiny facts,
real local tag acquisition/application, actual Bash3.2 and maintained
current-source closure/self-check. Deliberate faults for each retired
family's promised discrimination and enforced typed contracts observed
and restored; original observations mapped in the slice evidence.
44-file final broad gate, both typechecks, and 11-file repeated timing
passed locally; final published CI 789dee797 attempt 47534793189 remains
pending at review (no hosted verdict assumed). No new E2E drove this
work: existing small public commands retained actual filesystem/Git
integration as the explicitly selected deterministic implementation
boundary, full-payload E2E remains sibling-owned. No stale executable
selectors or retired fixture callers found.

ADR0002 fast discriminating feedback and coherent owners, ADR0003 exact
immutable tagged delivery, ADR0004 no overwrite without verified baseline/
explicit force and complete payload, ADR0005 deterministic cross-host
adapter proof are supported. No unresolved architecture or product
correction found. Shared observation and fixture-only bridge refactors
reduce duplicated test-local mechanics without a new independent test
wrapper, preserve existing default observation and use typed production
operations directly. North Star remains applicable to other planned
families; do not retire it based on this story. No general release choice,
host integration, update-window or product direction change. Local
family saving sufficient to support continuing existing queued family
work; exact hosted timing needed before any claim of hosted gain.

Process review enabled (skipProcessRetrospective false); deferred to
wrap-up because intentCoverage true and existing proof variants were
retired. Select one additional risk at wrap-up: old delivery history
must exclude source-only withheld paths even when bytes present so
force never removes client guidance. Existing comparator collision
scratch addresses a separate boundary; targeted history inclusion
fault can discriminate retained history/public cleanup proof. Retain
process review and intent coverage report/disposition before cleanup.

## Execution complete

Product advice: no change. Continue the already queued update-decision,
release selection/full-payload and further Distribution optimization
stories in their accepted order; the measured local savings support
the strategy, with existing deterministic public command boundaries
and current-source checks retained. No correction plan or new priority.

## Wrap-up evidence and disposition

Intent Coverage at implementation SHA 789dee797: Caught, no follow-up.
Scratch independent tiny tag witness showed wrong list membership and
classification of source-only bytes, exact maintained history tuples
and real force removal list failed, restored both checks green and
scratch retired. Report retained verbatim plus disposition in durable
Done record (reporting context file also survives checkout). Test wall
31.040s, invocation-to-report 196.808s, human/active agent effort not
separately available. No broader coverage claim. Deferred process
review complete from observed conversation, command receipts, and
coverage result. DearDough records three compact occurrences:
ODF-150 indirect native fixture identity missed, ODF-368 malformed
coordinator plan heading, DD-684 old observer runtime timeout with
successful current-runtime recovery. Intentional CI overlap not a
finding; no unverified agent/process cost claims. Existing 1000-line
retention ceiling preserved, whitespace only recovered via HEAD.
No correction or new priority. Keep both North Star topics active
because other stories still consume them; no direction retirement.
