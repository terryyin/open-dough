# Split the agent profile script by responsibility

**Identity:** SEED-476#split-the-agent-profile-script-by-responsibility

**Source:** [Split the agent profile script by responsibility](../../seeds/SEED-476-split-the-agent-profile-script-by-responsibility.md#split-the-agent-profile-script-by-responsibility)

## Goal and scope

Restore maintainability of the 275-line profile script by separating the
rotation, Git identity, and profile document responsibilities. The existing
assignment, publication, and Dashboard behavior and all test cases stay
unchanged. No compatibility facade, new configuration, profile migration,
release/update, or unrelated cleanup. Only source payload files and their
consumers change, not the installed managed copies or recorded native
evaluation evidence.

## Current decisions and architectural direction

PFE: the existing pure
[profile module](../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs)
already owns all three rules. Its workflow readers/writers, Dashboard
`interpretAgentProfiles`, roster and portrait consumers directly import them;
modularize this solution rather than duplicate any name, path, validation, or
rotation rule. The rotation module owns the collections, the setting path
and interpretation, selection, and derived known-name list; the identity
module uses that list and owns the Git agent/email and profile path spelling
(including the directory constant). The existing profile module uses both
to own the wire document, filename recognition, vocabulary and validation.
Dependencies flow toward rotation; none of the three imports Node APIs.
Do not change the shape of `agentIdentity` or the render/parse contract.

[ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
requires one representation of each domain concept and whole-product cohesion;
the shared pure implementation is that representation.
[ADR 0004 — Client installation and update](../../../docs/adrs/0004-client-installation-and-update-accepted.md)
requires the complete local payload across hosts; new relative modules belong
in the source payload, not hand-edited installed copies.
[ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
supports selecting evidence for this mechanical shared-code change rather
than new native discovery exercises.
[ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
keeps the published assignment record authoritative and Dashboard an observer;
do not change the recorded facts or the observation boundary.

Follow the [North Star: Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
by keeping direct imports and moving existing test cases without adding a
wrapper. Follow [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
existing runner boundaries stay unchanged. No UI action, synchronization,
or published Git-refresh changes are needed.

## Decisive premises

At the preparation revision `8ad075bb3`:

| Premise | Consuming operation and result |
| --- | --- |
| Rotation, identity and codec can be separated without a cycle or altered contract. | In the owned worktree, temporarily extract the three modules (113/24/137 lines before formatting), withdraw the activities export and redirect named imports in Distribution source and test consumers (46 tracked files including the old module); no facade. Run the four named files in the baseline below under Node 24.21.0. All 34 existing cases passed, including the transitive purity check, both rotations, legacy and preparation rendering/reading, invalid profile cases, and actual allocation from a Git revision. Reverted all scratch changes. |
| Completion and workspace-authorship consumers continue to use the same path, author and profile facts. | The same before/after command ran the real backlog completion CLI cases (release matching assignments and preserve other profiles) and repository fixture cases (actual per-worktree authorship, commits and branch facts): all 34 passed before and after. The later cohesive splitting of the oversized caller and test file remains to be proved in slice 2. |

Baseline/temporary extraction command (before any persistent source change):

```sh
PATH=/opt/homebrew/bin:$PATH node --test Distribution/tests/support/product-backlog-agent-profile.test.mjs Distribution/tests/skills/dough-execute-plan/agent-assignments.test.mjs Distribution/tests/support/product-backlog-complete-profile.test.mjs Distribution/tests/support/repository-fixture.test.mjs
```

34/34 cases passed in each run. The repository's named-file runner was also
available with Homebrew Bash on PATH (the initial system Bash 3 invocation
was refused before any test ran). These observations prove the separation at
the named boundaries, not the final Dashboard build, all shared fixture
readers, or their typechecks: those are delivery proof below. The worktree
had no local `node_modules` during preparation; use the checkout-bound
locked-dependency setup before execution's first gate. Do not assume the
integration checkout's installed dependencies are this checkout's.

## Execution context

Story Branch: `codex/split-the-agent-profile-script-by-responsibility` in the
established owned worktree, `origin/main`; Take at `89bf27b5bd004bd2f61f30cda59dc159f68db819`.
Locked `npm ci` and authored lint succeeded in this checkout. Installed CI
workflow resolution returned HTTP 404 despite direct authenticated workflow
visibility; no observer established. Local proof remains required.

## Ordered slices

### 1. Name collections and assignment rotation have one owner

Type: Structure
Status: done

Structure: directly own the evidenced oversized-script correction from
SEED-475 wrap-up. Extract the name collections, known-name list, settings
path/reader and rotation selection to `product-backlog-agent-rotation.mjs`.
Keep identity and codec consuming the same names, without changing the
order, default/nerds choice, error text, exhaustion, or lookup. Switch all
rotation consumers directly to that owner, including workflow scripts,
Dashboard server/TSX, helpers and test imports; update the existing avatar
mapping source reference in `dashboard/public/AVATARS.md`. No new
re-export. The old profile module is already under the limit after the
extraction. Keep identity and document together only until slice 2.

Proof: the existing profile/rotation cases plus `agent-assignments.test.mjs`
observe allocation at a published revision, held names, exhaustion and
setting errors; Dashboard roster-collection/scroll/portrait and launch
tests observe the same lists via their owning components and endpoints.
Run the focused Distribution and Dashboard tests (including consuming
fixture readers, not just direct importers) and authored lint/typechecks.
Search source-wide for imports of the moved symbols from the old module;
none remain except unchanged historical/installed artifacts. Verify sizes
after formatting. The profile-module transitive purity test still traverses
the extracted dependency.

Execution proof: moved blocks and all 13 edited test/helper bodies compared
exactly against the base (import declarations excepted). No stale moved
imports; independent refactor passed without edits. Named Distribution
profile/allocation and 11 fixture-reader/startup files passed; Dashboard
backend 9 files / 36 cases and frontend 6 files / 13 cases passed. All used
authored lint and existing named runners; logs and literal commands are in
the checkout Git evidence directory (`slice1-implementation-report.md`).
AC and headroom checked; heavy runs sequenced with competing E2E work.
E2E consumers remain owned by slice 2's final suites.

### 2. Git identity and published document each have one owner

Type: Structure
Status: done

Structure: finish the same evidenced correction. Move `agentIdentity`,
`agentNameOf` and `agentProfileDirectory` into
`product-backlog-agent-identity.mjs`. Leave file-name recognition and the
document reader/writer and validation in `product-backlog-agent-profile.mjs`;
they use the shared known-name and identity functions. Withdraw only the
unused export of `agentActivities` (validation still uses it). Redirect
all callers of the moved exports to their owner. Keep profile-only imports
unchanged. Preserve path casing, exact JSON spelling/schema, optional facts,
and rejection behavior.

Two expected edits are already oversized (current `wc -l`):
- `Distribution/src/skills/dough-product-backlog/scripts/product-backlog-complete.mjs`
  (253): extract the cohesive `releaseAgentProfiles` filesystem operation
  into a sibling profile-release module; leave the completion coordinator,
  done record/catalog functions and public completion entry points in place.
  Keep the lock/caller and returned released profiles unchanged. The
  `product-backlog-complete-profile.test.mjs` and credit/catalog/closure
  tests exercise these effects.
- `Distribution/tests/support/repository-fixture.test.mjs` (291): move the
  existing worktree identity/authorship cases into a sibling
  `repository-fixture-authorship.test.mjs`, with their existing imports and
  MakeMe setup; retain the other repository revision/publication cases in
  the original file. No helper or assertion changes. Run both files;
  check the repository runner selects both by name and ordinary discovery.

`repositoryTestData.mjs` (269) and `agentRosterRecords.ts` (260) import
only the unchanged rendering owner/contract, so need no edit. Other implicated
files close to the limit (e.g. `repository-revision-files.mjs`, 248;
`limitedAllocations.ts`, 249; `agent-roster.spec.ts`, 245) must be
checked after formatting; resolve any overflow along the affected concept's
cohesive seam, not by shortening tests or an arbitrary line cut.

Proof: rerun the baseline cases, with the two repository fixture files after
the split; also run the affected workflow, Dashboard and shared fixture
readers below. Scan every source, including JSDoc/dynamic imports, tests,
evaluation overlays and fixture selectors, for stale moved symbol imports.
Old module imports for profile symbols remain correct. Confirm no public
activities export, all three modules are directly used and their import
graph stays pure; all edited checked files are at most 250 lines.

Execution proof: exact identity/release operations, all nine fixture test
bodies (6+3, both discovered) and 80 redirect-only files preserved.
Independent refactor passed; format, lint, both typechecks and 86 sizes
passed (max 249). Focus: Distribution 35 files, backend 49, frontend 17
cases passed; one opt-in skip. Full Distribution: 687/687 discovered jobs,
including evaluation (matched inventory; wrapper assignment failed afterward).
Full backend: six initial load-related timeouts, controlled one-worker
diagnostic 20/20 at 1–2s for the affected assertions, then 2352 cases passed
with one opt-in skip. No test/timeout edits. Full frontend: interrupted on
battery; resumed with AC, 1090 cases passed before browser connection closed.
Four fresh-browser one-worker batches passed all 377 distinct files / 1142
cases, exact discovery and strict terminal receipts. Full E2E: 773/774
passed; ad hoc entry asserted while the published read was still in progress.
Trunk repair `eb4106d6b` waits for settled launch and published membership.
Merged trunk `4d13ca574` at `b3f0f9db5`; all 87 owned dirty file digests
identical, no stale imports in incoming source. Reconciled ad hoc and
maintenance E2E: 5/5 passed, lint/typechecks passed. No duplicate repair.
Evidence in checkout Git directory: `slice2-implementation-report.md`,
`slice2-full-*`, `slice2-frontend-batch-*`, `slice2-e2e-reconciled*`,
and retained failing trace. Own implementation and unchanged proof reused.
Intent Coverage at `adfefb9ad`: Caught (wrong worktree author email); no follow-up.

## Local gates and proof ownership

Before any test edit/move, use the project's
[MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and
[page-object](../../../.agents/skills/dough-page-objects/SKILL.md) selection
for consuming entries and new test paths. Change imports or case location
only. Check the test body/assertions against the pre-change case inventory.
Follow the [maintainer authoring instructions](../../../.agents/skills/author-open-dough-skills/SKILL.md)
for the source/installed split and the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply post-change refactor per slice; size-check every proposed and resulting
file. Follow the execution slice clock; each slice is sized for 15 active
minutes, using mechanical import edits and separate existing suite commands.

Local gate on awake macOS on AC (AGENTS.md): confirm `pmset -g batt` reports
AC, observe headroom/workload and competing test runs before launching; use
Bash 5 on PATH and `caffeinate -s -i` for long checks. Run consecutively,
not concurrently with other heavy runs. If the required host condition does
not hold, retain pending proof and follow executable-proof's deferral rule.

Both slices: after formatting, `npm run --silent lint -- --authored`,
`npm run typecheck:distribution`, `npm run typecheck:dashboard`. Use the
named baseline files through `bash scripts/test.sh` for focused Distribution
proof, plus the affected Dashboard spec files through existing Vitest configs
(`dashboard/backend.vitest.config.mts` and
`dashboard/frontend.vitest.config.mts`). Rediscover callers of moved names
before selecting affected specs; this includes the fixture-driven cases, not
only tests with imports.

Slice 2 final gate: the shared Distribution repository/revision/authorship
fixtures are consumed across workflow and Dashboard suites; full local
Distribution (including evaluation), Dashboard frontend/backend, and E2E
checks cover indirect consumers and overlay/installer file discovery. This
breadth is for the shared module/fixture changes, not a general local CI gate.

```sh
caffeinate -s -i npm run test
caffeinate -s -i npm run test:dashboard:backend
caffeinate -s -i npm run test:dashboard:frontend
caffeinate -s -i npm run test:e2e
```

| Promise | Owner | Observation |
| --- | --- | --- |
| Both rotations and invalid/exhausted settings unchanged | 1 | Profile rotation and actual revision allocation tests; roster, portrait and launch consumers |
| Correct identity and path, shared profile ownership | 2 | Existing profile tests, completion CLI and repository authorship cases, published observations and closure through the affected suites |
| Same profile format and validation, no unreported values | 2 | Existing render/read/rejection cases and assignment publication/readers; transitive pure-module test |
| Direct responsibility imports, unused export withdrawn, checked files within limit | 1, 2 (final) | Search old import paths by moved symbol, import graph, `wc -l` on all edited files after format; both typechecks |
| No changed test cases; caller and fixture behavior retained | 1, 2 (final) | Compare existing case names, setup and assertions including moved cases; focus then final affected suites |

## Plan review

Refinement not needed: two cohesive structure corrections, one domain model,
and a verified separation seam; the second slice owns the necessary oversized
importer reorganizations rather than concealing them in refactoring. No
remaining slice-specific concern identified. The full final checks are
execution proof, not tasks completed in preparation.

## Execution complete

Product advice: no change; existing responsibility boundaries and behavior are retained.
