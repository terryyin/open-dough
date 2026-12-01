# Prove published Intent evidence in Node Vitest

**Source:** [Prove published Intent evidence in Node Vitest](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#published-intent-evidence-via-vitest)

**Identity:** SEED-413#published-intent-evidence-via-vitest

## Goal and scope

Give Dashboard maintainers fast regression proof of the published Intent
answers a reader sees for the selected project and revision. Preserve the
selection, refusal and recovery observations below at the production boundary
that emits each answer. The [campaign coverage map](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#backend-vitest-replacement-coverage)
supplies the six legacy paths at `43b6506e7` and the comparison method.

[SEED-434](https://github.com/terryyin/open-dough/blob/d4012fb79b4470cc47d62036464b15cd1f781b72/.planning/seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)
delivered candidates, locations and selected file reads from the admitted
Review repository. [SEED-435](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
owns the move of CI branch history to local Git. The repeat correction
([plan 607](https://github.com/terryyin/open-dough/blob/cab1462759ae5824958396f60da8b2b33570181b/.planning/slice-plans/607-close-landed-ci-repeat-check-gaps/PLAN.md)) owns its product
repairs, repeat acceptance, high-load runs and open obligations. This plan owns
any residual Intent product-unit proof left by those deliveries, subject to
the recount below. Runner cutover owns runner infrastructure. Browser
navigation, rendering and retry journeys retain their E2E owners.

## Current decisions

- Follow [ADR 0008, Project Dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Use the supplier's admitted project and revision with real Git objects for
  published input. Preserve the existing distinction between choosing a
  published pin and selecting a file within it.
- Follow [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  [direct production testability](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Reuse `parseRequestedRead` and typed answer operations dispatched by
  `performedRead.ts`. The current candidates and locations operations take
  `PublishedSource` and a pinned reader. `performPinnedFileRead` already takes
  a narrow pinned-reader contract and owns the scope fallback. Preserve the
  whole-read failure classification used by the production dispatcher.
  The project-wide `projectBrowseRead.ts` and its Node spec demonstrate real
  Git and pin verification. Its whole-tree semantics cannot substitute for the
  story-scope selector. CI keeps the production status handler, configuration
  and kept-answer path, with GitHub Actions supplied at the existing typed
  provider seam. Add zero request or server wrappers in test support.
- Apply the [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md)
  to changed tests and the [page-object selection](../../../.agents/skills/dough-page-objects/SKILL.md)
  if a browser test needs editing. Reuse the shared repository and Intent
  builders. Supply Git objects, settings, and provider responses as inputs.
  Assert the answers and calls the production operation makes.
- Review the suppliers' accepted proof before editing. Use an equivalent
  maintained proof only after checking the setup, observed result and
  discrimination against the legacy promise. If a supplier changes a
  GitHub-specific error or interaction, preserve the corresponding supported
  outcome at the new boundary and record the old assertion's disposition.
  A changed product promise needs its own authority.

## Observed baseline and decisive premises

At `1edafb2d3` on 2026-11-29 SGT, the six exact paths in the proof map
passed with one worker, AC power, Node 24.21.0 and stock timeouts. The
maintained runner selected 19 Chromium-project cases and zero Node cases,
all first try. Wall time was 5.87 s at a starting load of 22.80 and cases
summed to 1.652 s. These are current GitHub-backed observations.

| Consuming operation | Observed result and remaining premise |
| --- | --- |
| Authenticated candidates, location listing and scoped `file-at` | The measured command below reached the legacy development-boundary answers for 18 cases. [SEED-434 plan 902 slices 5–7](https://github.com/terryyin/open-dough/blob/d4012fb79b4470cc47d62036464b15cd1f781b72/.planning/slice-plans/902-browse-published-intent-from-local-git/PLAN.md#5-read-intent-locations-from-the-review-repository) then observed these consumers on real routed Review origins. Its backend proofs exercised exact pinned results, absence, damaged objects, recovery and refusal of a non-selected neighbor. Use those observations to match the legacy assertions to maintained owners during the conversion. |
| Authenticated CI status | The same command reached five invalid fresh forms, a fresh unread answer, an empty kept read and two invalid kept forms. The exact trace was Actions runs, workflow, and commit list, with no extra calls for refusal or kept none. The accepted SEED-435 branch-history path and its provider interaction are unobserved. Replay these results at that boundary to identify the surviving interaction assertions. |
| Whole-project browse, generic pinned read and repeat follow-up | On the same revision, one-worker Node Vitest passed 14/14 first try across `intent/authenticated-read-project-browse.spec.ts` (6), `observation/authenticated-read-boundary.spec.ts` (6), and `intent/landed-ci-follow-up-reading.spec.ts` (2), via the maintained backend command. They reached real-Git whole-project browse, literal generic pinned read outcomes, and retained follow-up samples. These controls cover their own boundaries. They leave the selected Intent scope and post-correction repeat inventory to this plan. |
| Repeat selection after plan 607 | At the reviewed revision, `groupFiles(backendGroup)` found 12 backend paths in plan 607's proof selection. One is Node (`landed-ci-follow-up-reading`), nine repeat product paths belong to its conversions, one collector-lifetime path is slated for removal, and `landed-ci-server-lifetime` belongs to runner cutover. The planned residue is zero. The accepted runner selection and assertion ownership after delivery have not been observed. |

## Outside-in proof map

Paths are relative to `dashboard/backend-tests/intent/`. Durations in
milliseconds are per case in baseline reporter order.

| Legacy path | Observations to retain | Slice | Baseline ms |
| --- | --- | --- | --- |
| `authenticated-read-intent-candidates.spec.ts` | Fixed record bytes and pin, absent, transient unreadable, access refusal and unknown failure without recovery, mixed path or unpinned and unknown Intent refusal. | 1 | 100, 33, 28, 29, 29, 28 |
| `authenticated-read-intent-java.spec.ts` | Java with and without include, explicit sources and an unfamiliar filename. For each, listing and exact selected file text, excluded names and unsafe path, and no file read for a refused path. | 2 | 114, 48, 43 |
| `authenticated-read-intent-selection.spec.ts` | Matched TypeScript with rules and unmatched neighbor, an explicit extension-free sources selection, and sources precedence with invalid entries dropped. Observe listing, selected file bytes and refusals as applicable. | 2 | 107, 40, 36 |
| `authenticated-read-intent-locations.spec.ts` | Nested Gherkin with trimmed label and excluded snapshots, settings without locations, selected versus outside path and no outside file read, and usable, no-match and unsupported locations in one answer. | 2, 3 | 101, 31, 38, 43 |
| `authenticated-read-intent-locations-problems.spec.ts` | Malformed and transient unreadable settings, unmarked settings refusal, and a classified whole-read listing failure with path and revision. | 3 | 125, 61 |
| `intent-ci-status-read-boundary.spec.ts` | Unsafe or duplicated judged branch and mixed branch or revision refused before provider work, fresh unread on configured branch with an empty run list, empty kept read, malformed or duplicate kept flag, and no extra provider work. | 4 | 618 |
| Plan 607 residual product-unit cases | Recount against accepted delivery and name the proof owner for every path. | 5 | Integrated `980e5bbab`: 47 Node Vitest cases across ten specs. The one Playwright backend case, `landed-ci-server-lifetime`, belongs to runner cutover. No residual repeat product-unit case depends on Playwright. |

Retain [project and source browsing](../../../e2e/intent/intent-gherkin-browse.spec.ts),
[explicit-source presentation](../../../e2e/intent/intent-code-browse-sources.spec.ts),
[locations recovery](../../../e2e/intent/intent-read-boundary-recovery.spec.ts),
[candidates recovery](../../../e2e/intent/intent-candidates-read-recovery.spec.ts),
and [visible CI status and refresh](../../../e2e/intent/intent-ci-status-reads.spec.ts)
in their current browser journeys. Run an affected E2E reader if this story
changes the boundary it observes.

## Ordered slices

### 1. Prove the candidates record at its published pin

Type: Behavior
Status: planned

Given Git objects for the selected project at the admitted pin, an Intent
candidates read answers the fixed record at that pin or distinguishes absent
from unreadable with the relevant recovery outcome. Invalid or mixed reads
are refused at the real request parser before dispatch.

Proof: Call the production parser and candidates answer operation with its
published source, admitted revision and Git reader. Use newer content as a
contrast for the selected pin. Exercise classified acquisition failure at
the supplier's lowest typed I/O seam where real Git cannot represent the
failure. Replace the six mapped legacy cases with discriminating Node proof.

### 2. Prove that listing and opening a file agree on the selected scope

Type: Behavior
Status: planned

Given published locations, a locations read lists the matching sources and
a scoped file read returns the selected text at that pin. Unsafe paths and
nonmembers receive the refusal the parser or reachability rule owns.

Proof: Use real published settings and source blobs with matching and
neighboring files. Feed the production parser, listing and scoped file
handler the same source and revision. Observe file bytes, metadata and the
absence of a contents read for refused paths at the Git read boundary.
Preserve Java, TypeScript, Gherkin and explicit-source contrasts in the map.
A folder-only rule must fail the matching and neighbor proof.

### 3. Prove the locations answer when evidence is missing or unreadable

Type: Behavior
Status: planned

Given absent, malformed or unreadable settings or a failed tree listing,
a locations read returns the supported distinct outcomes with appropriate
recovery. A usable location still lists files alongside empty, missing or
unsupported locations.

Proof: Run the real locations answer and its production failure mapping
with an admitted source and pin. Use absent and malformed Git inputs and
typed reader failures for fault cases, preserving the difference between a
settings answer and a whole-read failure. Finish the locations path
disposition with slice 2's accepted replacement.

### 4. Prove CI status admission, fresh unread and kept none

Type: Behavior
Status: planned

Given the configured branch with verified published history and an empty
CI run list, a fresh read reports unread. Kept none and malformed requests
perform no additional CI work.

Proof: Use the production parser and typed status answer with the
supplier's local branch-history input, the CI configuration for the fixture
project, the real kept-answer path and the typed Actions seam. Assert the
fresh branch, unread state and freshness, kept none, refusals and ordered
provider calls. Translate the old commit-list assertion into observation
of the published Git history used by the production judgment.

### 5. Account for repeat proof remaining after the correction

Type: Behavior
Status: planned

Given the correction's accepted result, the backend selection leaves no
Intent repeat product-unit case in this story dependent on Playwright.

Proof: Compare the accepted proof selection and its dispositions with plan
607's current inventory and list the named paths with the maintained runner.
Confirm the expected zero residue, the standalone collector removal and
the cutover ownership of the server fixture. If a product case survives,
trace it to its observable result. Reassess sizing and amend the plan
before any conversion outside the mapped proof. Reuse accepted repeat
load and E2E proof under its own owner.

## Proof and local gate

Run the exact legacy selection and the mapped Node receiving selection
with `--list` to verify engine, paths and case counts. Repeat the one-worker
measurement on the accepted supplier checkout before replacing cases and
on the final candidate under comparable load. The preparation command was

```sh
npm run test:dashboard:backend -- --workers=1 \
  dashboard/backend-tests/intent/authenticated-read-intent-candidates.spec.ts \
  dashboard/backend-tests/intent/authenticated-read-intent-java.spec.ts \
  dashboard/backend-tests/intent/authenticated-read-intent-selection.spec.ts \
  dashboard/backend-tests/intent/authenticated-read-intent-locations-problems.spec.ts \
  dashboard/backend-tests/intent/authenticated-read-intent-locations.spec.ts \
  dashboard/backend-tests/intent/intent-ci-status-read-boundary.spec.ts
```

Use `OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` and
`OPEN_DOUGH_DASHBOARD_BACKEND_TIMES` for per-case evidence, and record wall
time, summed time, case times against roughly 100 ms, engine counts, retries
and the owner and cost of any moved proof. Run `npm run typecheck:dashboard`
for TypeScript changes. Trace changed production seams and any retired
support under [choose proof from the changed effect](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).
Use awake macOS on AC under `caffeinate -s -i` for long checks per
[AGENTS.md](../../../AGENTS.md). Use default timeouts and apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Plan review

Slice-plan refinement was unnecessary after grouping the observations into
four independent proof loops and a bounded repeat recount. Each conversion
is sized for one slice on a settled provider boundary. No common harness
or speculative helper is needed. The unobserved supplier profiles affect
slices 1–4 and leave their failure and interaction proof unsettled. The
unobserved repeat inventory affects slice 5 and leaves its final proof
ownership and sizing unverified. Reassess on the accepted revisions.
