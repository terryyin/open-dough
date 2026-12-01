# Prove published Intent evidence in Node Vitest

**Source:** [Prove published Intent evidence in Node Vitest](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#published-intent-evidence-via-vitest)

**Identity:** SEED-413#published-intent-evidence-via-vitest

## Execution context

- Story Branch Mode in the owned
  `/Users/terryyin/git/open-dough/.worktrees/prove-published-intent-evidence-in-node-vitest`
  checkout on `codex/prove-published-intent-evidence-in-node-vitest`, created
  for this identity. The local integration checkout is
  `/Users/terryyin/git/open-dough`. The authorized trunk is `origin/main`.
- Publisher `dashboard-territory.local-open-dough`, agent `Kirara-chan`,
  starting revision `9074ca114261eda21f00961d0ad0098787535890`. The established
  claim `303b5da5741f11707b3586da3b4d16a61eefacff` is accepted on trunk and
  the execution branch.
- Codex coordinator `kirara-d080d0bb` observes GitHub Actions `ci.yml` on
  `terryyin/open-dough:codex/prove-published-intent-evidence-in-node-vitest`.
  Observer `/tmp/dough-ci-501/watch-3SfY4s`, PID 29840, tool session 65236,
  cell `g249:15`. Checkout-local locked dependencies, native runtime and
  Dashboard typecheck verified before slice 1.

## Goal and scope

Give Dashboard maintainers fast regression proof of the published Intent
answers a reader sees for the selected project and revision. Preserve the
selection, refusal and CI status observations below at the production boundary
that emits each answer. The [campaign coverage map](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#backend-vitest-replacement-coverage)
supplies the six legacy paths and the comparison method.

[SEED-434](https://github.com/terryyin/open-dough/blob/d4012fb79b4470cc47d62036464b15cd1f781b72/.planning/seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)
moved candidates, locations and selected file reads to the admitted Review
repository and converted two of the six paths to Node Vitest.
[SEED-435](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
moved CI branch history to verified local Git and added two cases to the CI
status path. This plan converts the remaining 13 Chromium cases in four
paths. The repeat correction left no residue (see the baseline). Runner
cutover owns runner infrastructure and the routed-origin CI specs SEED-435
added elsewhere. Browser navigation, rendering and retry journeys retain
their E2E owners.

## Current decisions

- Follow [ADR 0008, Project Dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Use the admitted project and revision with real Git objects for published
  input. Preserve the existing distinction between choosing a published pin
  and selecting a file within it.
- Follow [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  [direct production testability](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the in-process authenticated read boundary
  (`startInProcessAuthenticatedRead`) that the converted Intent siblings and
  `intent-ci-github-wait.spec.ts` already use. It runs the production
  middleware and `ProjectRefresh` with a real published origin and the fake
  GitHub seam. For the reuse-window case, pass a `ProjectRefresh` with a
  `reuseMs` option through the boundary's `install` parameter. Add no new
  request or server wrappers to test support. Delete Playwright-only support
  that loses its last consumer.
- Apply the [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md)
  to changed tests and the [page-object selection](../../../.agents/skills/dough-page-objects/SKILL.md)
  if a browser test needs editing. Reuse the shared repository, Intent and
  `trunkCiAnswers` builders. Assert the answers and the calls the production
  path makes.
- Retain every legacy assertion's observation in the converted case or name
  its maintained owner. A changed product promise needs its own authority.

## Observed baseline and decisive premises

On 2026-12-01 at `d371cd13e`, with Node 24.21.0, one worker, AC power,
stock timeouts and a load of about 6, the six paths selected 26 cases with
`--list`: 13 Node and 13 Chromium. All passed first try. The 13 Chromium
cases took 7.80 s of runner time and 4.49 s summed.

| Consuming operation | Observed result |
| --- | --- |
| Candidates read (`authenticated-read-intent-candidates.spec.ts`) | Already Node Vitest after SEED-434 (`df14e5acd`), six cases. Observes the exact record at an older pin with one cold fetch, a Board-confirmed pin, absence, a corrupt blob as unreadable with reread after repair, an excluded pin refusal, and refusal of supplied path, unpinned, unknown and mixed reads. The legacy access-refusal and unknown-failure cases were GitHub reader errors. They were retired with that reader, and local unreadability with recovery replaced them. No work remains. |
| Locations failures (`authenticated-read-intent-locations-problems.spec.ts`) | Already Node Vitest after SEED-434 (`d94c45d75`), seven cases. Observes absent and malformed settings, corrupt settings with reread after repair, a corrupt configured subtree failing with its path, cold and warm reads, a Board pin, and an excluded revision. The legacy unmarked-403 settings refusal was a GitHub reader error. It was retired with that reader, and the corrupt-settings and corrupt-subtree cases replace it. No work remains. |
| Java, selection and locations listing with scoped `file-at` | Ten Chromium cases. Each starts `startDashboardServer(developmentBoundary)`, publishes through `publishes()` and reads with `rawRequest`. The Node siblings above show the same published origin and the in-process boundary answering locations and `file-at` on Node. Per-case times were 294, 280, 251 (Java), 234, 209, 133 (selection), and 122, 101, 170, 121 ms (locations). |
| CI status (`intent-ci-status-read-boundary.spec.ts`) | Three Chromium cases, at 713, 956 and 906 ms. SEED-435's accepted boundary replaced the old commit-list trace. Five unsafe or mixed fresh forms make zero provider calls. A fresh read with an empty run list answers `main`, `unread`, `fresh` after exactly `actions-runs` and `actions-workflow`. A kept read with nothing stored answers `{ none: true }`, and two malformed kept forms are refused, all with no further calls. A verified head names the earlier first parent's run (`Add login`, two later without result). An origin that cannot be verified answers unread with the reason while the kept verdict survives. A repeat inside a 60 s reuse window answers from the verified pin and still asks CI twice. On Node, `intent-ci-github-wait.spec.ts` already reaches this status path through the in-process boundary with `publishes()` and `trunkCi`. That spec passed on Node at `d371cd13e` in 779 ms. `disconnectOriginThroughServedHomes` takes the `FakeGitHub` that boundary exposes, and `SharedVerifiedOriginTrunk` accepts `reuseMs`. |
| Repeat residue after plan 607 | At `d371cd13e`, `--list` over the eleven backend paths in [plan 607's proof selection](https://github.com/terryyin/open-dough/blob/cab1462759ae5824958396f60da8b2b33570181b/.planning/slice-plans/607-close-landed-ci-repeat-check-gaps/proof-selection.txt) selected 47 Node cases and one Chromium case, `landed-ci-server-lifetime`, which runner cutover owns. No repeat product-unit case remains for this story. |

## Outside-in proof map

Paths are relative to `dashboard/backend-tests/intent/`.

| Legacy path | Observations to retain | Slice |
| --- | --- | --- |
| `authenticated-read-intent-java.spec.ts` | Java with and without include, explicit sources and an unfamiliar filename. For each, the listing and exact selected file text, excluded names and unsafe path, and no file read for a refused path. | 1 |
| `authenticated-read-intent-selection.spec.ts` | Matched TypeScript with rules and an unmatched neighbor, an explicit extension-free sources selection, and sources precedence with invalid entries dropped. Observe the listing, selected file bytes and refusals as applicable. | 1 |
| `authenticated-read-intent-locations.spec.ts` | Nested Gherkin with a trimmed label and excluded snapshots, settings without locations, a selected versus outside path with no outside file read, and usable, no-match and unsupported locations in one answer. | 1 |
| `intent-ci-status-read-boundary.spec.ts` | The refusals, fresh unread, kept none and malformed kept forms with the exact provider-call trace. Also the verified-head pass with subject and later count, unverified Git keeping the kept verdict, and the repeat inside the reuse window. | 2 |
| `authenticated-read-intent-candidates.spec.ts`, `authenticated-read-intent-locations-problems.spec.ts` | Already Node. Keep them in the final selection's comparison. | — |

Keep [project and source browsing](../../../e2e/intent/intent-gherkin-browse.spec.ts),
[explicit-source presentation](../../../e2e/intent/intent-code-browse-sources.spec.ts),
[locations recovery](../../../e2e/intent/intent-read-boundary-recovery.spec.ts),
[candidates recovery](../../../e2e/intent/intent-candidates-read-recovery.spec.ts),
and [visible CI status and refresh](../../../e2e/intent/intent-ci-status-reads.spec.ts)
as they are. Run an affected E2E reader if this story changes the boundary
it observes.

## Ordered slices

### 1. Prove that listing and opening a file agree on the selected scope

Type: Behavior
Status: done

Given published settings and source blobs at an admitted pin, a locations
read lists the matching sources, and a scoped file read returns the
selected text at that pin. Unsafe paths and nonmembers receive the refusal
that the parser or the reachability rule owns.

Proof: Convert the ten mapped Chromium cases to Node Vitest through the
in-process boundary with the same published origin. Observe file bytes, the
listing and its labels, and the absence of a contents read for a refused path.
Preserve the Java, TypeScript, Gherkin and explicit-source contrasts. A
folder-only rule must fail the matching-and-neighbor proof. `--list` on the
three paths shows only `[node]` cases.

Accepted proof: one-worker, lint-first focused proof passed 10 cases and
`--list` named the same 10 Node cases. The Java cases use literal test titles
so the static listing counts each one. In Java, selection and locations,
call-through observations identify the selected local file read and confirm
that refused files never reach it. The real same-folder TypeScript neighbor
returns a reachability refusal and is absent from the listing.

The Java spec's old mounted Dashboard launch lost its last caller. Retired
that launch and two fixture-only tests of its ownership guard. The mounted
Board and Taken Review test still uses the boundary selector. Its three
cases, the selector's incident-lifecycle exclusion, the worker's boundary
artifact request and four live Cursor stand-in cases passed. The existing
runner-cutover story owns removing the now-redundant `liveServer` annotations
across the remaining fixtures.

Published to the execution branch at
`ca69dfd07407664cb06970fd1ef1081e04ad6491` and registered on the Codex observer.

### 2. Prove CI status admission, verified-head judgment and kept answers

Type: Behavior
Status: done

Given the configured branch at a verified published head, the CI status
read answers fresh with the right judgment and keeps it. It refuses unsafe
or mixed requests and answers kept none before any provider work. An
unverified origin answers unread without replacing the kept verdict.

Proof: Convert the three mapped cases to Node Vitest through the in-process
boundary with `publishes({ ancestry: trunkCiAncestry })`, `trunkCi`, and
`disconnectOriginThroughServedHomes` on the boundary's fake GitHub. For the
repeat case, install a `ProjectRefresh` with a 60 s `reuseMs`. Assert the
same answers and the exact `judgmentCalls` trace as the baseline row.
`--list` on the path shows only `[node]` cases.

Accepted proof. Three Node cases passed with the original answers and exact
provider-call trace. The disconnected-origin case keeps the former zero reuse
window and the in-process worker starts every case with clear kept-answer
memory. The repeat uses its own 60-second `ProjectRefresh`. The three cases
listed individually on Node. The change only touches the subject spec and
reuses the existing fixture and data builders.

Slice 2 was published at `207e07885dfd88ee0573bd0903804142746e4e77`
and registered on the execution-branch observer. Dashboard typecheck passed.

## Execution complete

Product advice: no change. The runtime record accounts for the complete
published Intent family. The runner-cutover story can consume this proof
disposition, and the browser journeys continue to own visible behavior.

## Proof and local gate

The focused proof command for each slice is

```sh
npm run --silent lint -- --authored && \
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run test:dashboard:backend -- --workers=1 <slice paths>
```

At the end, run the six paths with `--list` and confirm 26 `[node]` cases,
or the mapped cases with any recorded replacement. Then run them once with
`OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` under comparable load. Record
wall time, summed time, per-case times against roughly 100 ms, engine counts
and retries, and compare with the baseline above. Run
`npm run typecheck:dashboard` for TypeScript changes. Trace changed
production seams and any retired support under [choose proof from the changed effect](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).
Run long checks on an awake macOS machine on AC power under
`caffeinate -s -i`, as [AGENTS.md](../../../AGENTS.md) requires. Use default
timeouts and apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Final family measurement

On 2026-12-01, Node 24.21.0, one worker, AC power, default timeouts and
one-minute load 5.04 at start and 4.81 at finish, the six paths passed all
26 cases on Node on their first attempt. The backend proof record reports
13.743 s elapsed and 11.041 s summed case time. Vitest reports 13.45 s.
The 13 migrated cases sum to 3.539 s, down 21% from the same cases' 4.490 s
legacy baseline. The baseline's 7.80 s runner time covers only the 13
Chromium cases. One of the final 26 cases took 100 ms or less. Rounded case
times are in order within each spec.

| Spec | Node case times (ms) | Legacy case times (ms) |
| --- | --- | --- |
| `authenticated-read-intent-java` | 357, 324, 388 | 294, 280, 251 |
| `authenticated-read-intent-selection` | 230, 222, 146 | 234, 209, 133 |
| `authenticated-read-intent-locations` | 201, 138, 193, 167 | 122, 101, 170, 121 |
| `intent-ci-status-read-boundary` | 439, 374, 361 | 713, 956, 906 |
| `authenticated-read-intent-candidates` | 817, 573, 525, 696, 817, 63 | Already Node |
| `authenticated-read-intent-locations-problems` | 627, 544, 665, 502, 516, 572, 586 | Already Node |

The backend group's static `--list` prints 25 Node rows with the absent and
malformed settings `test.each` represented by one row. Native `vitest list
--no-staticParse` under the backend config collects all 26, and the proof
record confirms both settings variants ran and passed. This accounts for all
13 previously migrated cases and all 13 newly migrated cases.

## Plan review

Slice-plan refinement was not needed. The suppliers' deliveries reduced the
work to two independent conversions, each on a settled boundary that
existing Node specs already reach. This review found no remaining
slice-specific concern.
