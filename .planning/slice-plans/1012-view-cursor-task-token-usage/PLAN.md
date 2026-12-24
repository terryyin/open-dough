# View token usage for dashboard-launched Cursor tasks

**Identity:** SEED-360#view-cursor-task-token-usage

**Source:** [View token usage for dashboard-launched Cursor tasks](../../seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage)

## Goal and scope

Terry can check whether the price-weighted usage of finished
dashboard-launched GraphBuild tasks is trending up or down for one launch
workflow, and inspect any single task behind the trend, in System settings →
Usage. The host identity stays `cursor`; the view names the tool GraphBuild.
The source owns the final behavior, restrictions and examples. Preparation
authorizes no execution.

Exclude Grok Build cloud usage, Admin API joins, CSV, OpenTelemetry, billing,
weekly-pool accounting, live in-progress usage, historical Cursor CLI
sessions without GraphBuild usage, and a per-category token breakdown.

## Existing solution and architecture

PFE found the Usage store, Token index, Refresh, launch catalog and
`hostDescriptions` already own this view for Codex and Claude Code. Reuse
them. Add a GraphBuild reader beside `codexUsage.ts` and `claudeUsage.ts`.
Make `usageTools` the one host list. Do not reuse `agentEffortCursor.ts`,
which reads old transcripts and reports token counters unavailable. Do not
collect from `grok usage` turn rows, `~/.grok/sessions`, or `grok-task-ends`.

GraphBuild persists dashboard-launch usage at
`~/.grok/agent-host/sessions/<sessionId>/usage.json`. The documented
`grok usage <session-id>` command returns the same session totals, but its
turn rows omit `turnId` and fold worker tokens into parent-turn sums. Collection
reads `usage.json` turns, including worker turns whose `turnId` starts with
`usage:`, so each turn counts once and a worker is priced at its own model.
Session effort comes from the `grok-session-effort` sidecar. Input is
inclusive of cache, as Codex input is. Cache writes take the input rate
because the 2026-12-24 rate card lists no separate cache-write charge.

`retainedUsageTasks.ts` currently skips `host === "cursor"`. Usage records,
Refresh, import roots, the Token index query and the chart traces admit only
Codex and Claude Code. `nativeUsageFiles` yields only `.jsonl` / `.jsonl.zst`,
so GraphBuild listing is its own walk of `usage.json`. Recovered dashboard
GraphBuild tasks come from transcripts that carry `Dashboard reporting
context` with `host: cursor`, not from `usage.json` or `meta.json` alone.

The GraphBuild tariff is source data beside the Codex and Claude tariffs.
Grok 4.7 standard rates read on 2026-12-24: input $2, cache read $0.50,
output $6 per 1M; cache write `-`. The index is Grok 4.7 input-token
equivalents. A recorded Fast or 500k model stays unpriced and is not given a
substitute rate. When GraphBuild records only `grok-4.7`, price that usage at
the standard rates and name in the cohort note that Fast and long-context
surcharges are not observed.

Follow [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
(one representation per concept),
[ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
(derived presentation over recorded evidence; launch records stay
machine-local; no database),
[ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
(native checks on real GraphBuild sessions, slice 8) and
[ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
(an observation, not an improvement or billing claim). No conflict found.

Cite these [North Star](../../NORTH-STAR.md) topics: “Make production code
directly testable instead of growing test support” (new fixtures stay data
builders; page objects only on e2e), “Act as soon as the page allows”, and
“Plain Vitest for unit tests; Playwright only for E2E”. The
[Dashboard UX/UI North Star](../../../docs/dashboard-ux-ui-north-star.md)
has no Usage topic.

**File-size reorganization.** `usageRefresh.ts` is 236 lines. Adding a third
host reading there would pass 250. Slice 6 moves each host's reading into its
own module and leaves Refresh as the shared write. `usageScan.ts` is 205
lines: GraphBuild collection lives in its own module, and scan only calls it.
`usageContributions.ts` is 250 lines and stays untouched unless a later slice
must edit it; that slice then owns its cohesive split. `usageTariffs.ts` is
164 lines; if the GraphBuild tariff would pass 250, split tariffs by tool in
the slice that adds it. Chart and page-object files that pass 250 after a
third tool split along the existing tool/trace seam in that same slice.

## Proof ownership

| Source promise | Owning slice and observable proof |
| --- | --- |
| GraphBuild launches enter the usage population, including recovered dashboard tasks | 1: Import of a retained GraphBuild launch stores a `cursor` task; a transcript with `host: cursor` reporting and no launch record recovers that dashboard task; Codex and Claude tasks stay as they are. Usage still refuses `tool=cursor`. |
| Collection reads persisted session usage, workers included, each turn once | 2: Import of a fixture `usage.json` with parent and worker turns stores those counters once; a second import leaves the store unchanged; CLI-shaped turns without `turnId` are not the source. |
| Choose GraphBuild and read its Token index; examples 1, 5, 6 at the route | 3: Backend cohort over a GraphBuild store gives independently computed Grok 4.7 indices; a Fast or 500k turn leaves the task unpriced; `GET tool=cursor` is accepted; Codex and Claude answers stay unchanged. Adding `cursor` to `usageTools` also offers GraphBuild in the view, so existing Codex and Claude frontend and E2E Usage journeys stay green with a third chart slot. |
| Usage view offers GraphBuild; example 6 in the view | 4: Frontend and E2E choose GraphBuild, see its tariff label, points and third trace; the empty prompt names GraphBuild; when only `grok-4.7` is recorded the cohort note names unobserved Fast and long-context surcharges; choosing Codex or Claude Code shows the unchanged answer. |
| Coverage gap, unavailable, older launch; examples 3, 4 | 5: Backend missing worker usage is partial with that gap and out of the average; a launch with no `usage.json` is unavailable, not zero; an older retained launch without usage is unavailable. Frontend detail names the gap. |
| Refresh split keeps Codex and Claude Refresh | 6: Existing Codex and Claude Refresh specs stay green; `usageRefresh.ts` stays at or under 250 lines. |
| Refresh brings GraphBuild usage once; example 2 | 7: Backend Refresh after a new GraphBuild launch with a worker adds its point; a repeated unchanged Refresh leaves store bytes unchanged; E2E Refresh writes a GraphBuild session and sees the new point; checking text stays “Checking for new usage…”. |
| Real history priced; native validation | 8: On this Mac, after backing up the live store, import fills GraphBuild usage; the real dashboard GraphBuild cohort shows priced retained launches; one session's `usage.json` totals match `grok usage`. |

During implementation, account for these consumers: host enums and
`usageTools`, `retainedUsageTasks`, recovered-task host parsing, import and
Refresh roots, `token-index.spec.ts` `tool=cursor` 400, chart traces and
page objects, the empty Tools prompt, and `usageImportReport` `byHost`.

## Ordered slices

Each slice targets 15 active minutes, including proof and cleanup.

### 1. Admit GraphBuild launches into usage records
Type: Structure
Status: done
Proof: Backend `usage-history/retained-usage` plus a new GraphBuild retained
case; recovered-task case from a GraphBuild transcript with `host: cursor`
reporting; existing Codex and Claude retained cases stay green; `GET
tool=cursor` still 400.

Internal change: usage host enums and recovered-task parsing admit `cursor`;
`retainedUsageTasks` keeps GraphBuild launches; recovered dashboard GraphBuild
tasks come from transcripts. Usage still offers only Codex and Claude Code.
Enables slice 2's collection against known GraphBuild tasks.

Accepted proof: authored lint plus backend `usage-history/retained-usage`,
`recovered-tasks`, `token-index` and `cursor-retained-usage` (22 files, 66
tests) and `typecheck:dashboard`, both exit 0 after the refactor replacement
run. `cursor-retained-usage.spec.ts` stores a retained GraphBuild launch as a
`cursor` task and recovers a dashboard GraphBuild task from a transcript with
`host: cursor` reporting. `token-index.spec.ts` still refuses `GET
tool=cursor`. Agent-effort selection stayed green (10 tests).

### 2. Read GraphBuild session usage into the store
Type: Structure
Status: done
Proof: New backend `usage-history/cursor-usage` spec: fixture session with
parent and worker turns, inclusive input, model and effort; repeated import
counts each `turnId` once; a missing `usage.json` leaves the task without
counters. Existing Codex and Claude import specs stay green.

Internal change: a GraphBuild reader lists
`<home>/.grok/agent-host/sessions/<sessionId>/usage.json` for known tasks,
maps turns onto usage records with definition `cursor-inclusive-input`, and
writes through the same store lock and contribution replacement. Import grows
a GraphBuild root beside the Codex and Claude roots. Enables slice 3's
pricing. `nativeUsageFiles` stays the jsonl walker.

Accepted proof: authored lint plus backend `usage-history/cursor-usage`,
`codex-usage`, `claude-usage`, `cursor-retained-usage`, `import-report`,
`earlier-store-conversion` and `usage-history-write-failures` (9 files, 20
tests) and `typecheck:dashboard`, both exit 0 after the refactor replacement
run at `e1da320` with uncommitted slice 2. `cursor-usage.spec.ts` stores
parent and worker turns once with inclusive input, model and effort; a second
import leaves the store unchanged; a missing `usage.json` leaves counters
null; CLI-shaped turns without `turnId` are ignored. Codex and Claude import
specs stayed green. `usageTools` remains `["codex","claude"]`. Refresh is
unchanged.

### 3. Price GraphBuild Token index at the Usage route
Type: Behavior
Status: done
Proof: Source examples 1, 5 and 6 at `readTokenIndex`; independently computed
figures from the 2026-12-24 Grok 4.7 rates; Fast or 500k unpriced and counted;
existing Codex and Claude token-index specs stay green. Because `usageTools`
is both the route admission list and the view's offered tools, existing
frontend `system-settings-usage` and E2E
`configuration/system-settings-usage-tools.spec.ts` Codex and Claude journeys
stay green after GraphBuild is offered as a third unchecked tool. Chart slot 2
gets its own mark, `history-chart-trace-2` styles and swatch. Page objects
admit GraphBuild without requiring the GraphBuild choose journey.

Behavior: a store with finished GraphBuild dashboard launches → `GET
tool=cursor` → their points, average and detail under the named GraphBuild
tariff, workers weighted at their own models; Codex and Claude answers stay
unchanged. A Fast or 500k recorded model is unpriced and is not substituted.
`usageTools` becomes `["codex","claude","cursor"]`. The default Usage
selection stays Codex. Choosing GraphBuild in the view is slice 4.

Accepted proof: authored lint plus backend `usage-history/token-index`,
`cursor-token-index`, `cursor-usage` and `token-index-claude` (21 files, 67
tests) and `typecheck:dashboard`, both exit 0 at `9a4fcfd` with uncommitted
slice 3. `cursor-token-index.spec.ts` prices finished GraphBuild launches at
independently computed Grok 4.7 figures, weights a worker at its own model,
and leaves Codex and Claude answers unchanged; a Fast or 500k model leaves
the task unpriced and unsubstituted. After the refactor, authored lint plus
frontend `system-settings-usage` (12 files, 38 tests) and E2E
`configuration/system-settings-usage-tools.spec.ts` (1 test) and
`configuration/system-settings-usage.spec.ts` (2 tests) stayed exit 0.
Usage offers GraphBuild unchecked with `usage-swatch-tool-2`. Chart slot 2
draws squares with `history-chart-trace-2` styles. Default selection stays
Codex.

### 4. Choose GraphBuild in Usage
Type: Behavior
Status: done
Proof: Source examples 1 and 6 in the view; Frontend
`system-settings-usage-tool` and a new GraphBuild frontend spec; E2E
`configuration/system-settings-usage-tools.spec.ts` plus a GraphBuild tools
case.

Behavior: Usage with finished GraphBuild launches → choose GraphBuild → the
view names GraphBuild, shows its tariff and points, and keeps the other
filters where their values still exist; switching back to Codex or Claude
Code shows that tool's answer unchanged. The empty prompt names GraphBuild
with the other tools. When only `grok-4.7` is recorded, the cohort note names
unobserved Fast and long-context surcharges.

Accepted proof: authored lint plus frontend `system-settings-usage` (13
files, 39 tests) exit 0 at `44846b94` with uncommitted slice 4.
`system-settings-usage-graphbuild.spec.ts` chooses GraphBuild, sees tariff
`Grok 4.7 rate card read 2026-12-24 · standard speed · Grok 4.7 input-token
equivalents`, point `Nov 1 · GraphBuild · 4,950`, keeps Effort `high`, and
restores Codex `1,950` and Claude Code `6,000`. The empty prompt is `Select
Codex, Claude Code or GraphBuild to show its token index.` E2E
`configuration/system-settings-usage-graphbuild.spec.ts` imports parent and
worker `usage.json` turns and sees `Nov 6 · GraphBuild · 4,950`, the
GraphBuild tariff, the note `Fast and long-context surcharges are not
observed`, one chart square, and unchanged Codex and Claude answers. Existing
E2E tools and Codex Usage journeys stayed green with GraphBuild offered
unchecked. After the refactor, authored lint plus frontend
`system-settings-usage` (13 files, 39 tests) and E2E
`configuration/system-settings-usage-graphbuild.spec.ts` (1 test) stayed exit
0. The empty prompt now names offered tools from `usageTools`.

### 5. Show GraphBuild coverage honestly
Type: Behavior
Status: done
Proof: Source examples 3 and 4; Backend coverage cases for missing worker
usage, missing `usage.json`, and an older retained launch; Frontend detail
wording.

Behavior: a GraphBuild launch whose worker usage is unavailable → partial
mark, the gap named, observed parent usage shown, out of the average; a
launch with no usage record, including an older launch kept in launch
history, shows usage unavailable rather than zero.

Accepted proof: authored lint plus backend `usage-history/cursor-coverage`,
`cursor-usage`, `cursor-token-index`, `token-index-claude-coverage` and
`token-index-eligibility` (5 files, 15 tests) exit 0 at `ff044429` with
uncommitted slice 5. `cursor-coverage.spec.ts` marks a GraphBuild launch
whose worker ran without usage partial with `missing-worker-evidence`, shows
the independently computed parent index, and keeps it out of the average; a
launch with no `usage.json` and an older retained launch without usage are
counted unavailable rather than plotted as zero. Codex and Claude answers
stay unchanged. After the CI repair, E2E
`configuration/system-settings-usage-tools.spec.ts` and
`configuration/system-settings-usage-graphbuild.spec.ts` (2 tests) stayed
exit 0 at `8fa6ce21` with uncommitted slice 5. After the refactor, authored
lint plus the same backend command (5 files, 15 tests) and frontend
`system-settings-usage` (13 files, 41 tests) stayed exit 0 at `8fa6ce21`
with the refactored uncommitted change. Frontend detail names `Partial ·
Worker usage missing`; the unavailable case counts `1 usage unavailable`.
E2E proof was reused: the refactor did not change chart points, cohort-note
production, or the E2E specs.

### 6. Split Refresh readings by host
Type: Structure
Status: done
Proof: Existing `usage-history/token-index-refresh` and
`token-index-refresh-claude` specs stay green; `usageRefresh.ts` is at or
under 250 lines.

Internal change: move Codex and Claude readings out of `usageRefresh.ts` so
Refresh remains the shared cutoff, catalog, write and check time. Preserved
behavior: Refresh still brings Codex and Claude usage written since the last
check. Enables slice 7's GraphBuild reading without passing the size check.

Accepted proof: authored lint plus backend `usage-history/token-index-refresh`,
`repeated-checks`, `usage-check-freshness`, `token-index-provisional`,
`native-reader-gaps` and `earlier-store-conversion` (12 files, 35 tests) exit
0 at `f9baaecb` with uncommitted slice 6. Codex Refresh still reads changed
roots and older workers without double-counting (`SEED-7#first` 2_900,
`SEED-7#second` 6_150); Claude Refresh still imports the new launch and its
worker once and excludes unrelated sessions (1_950 and 4_900). After the
refactor, the same command stayed exit 0 at `f9baaecb` with the shared
history cutoff in `usageRefreshReading.ts`. `usageRefresh.ts` is 67 lines.

### 7. Refresh brings in GraphBuild usage
Type: Behavior
Status: done
Proof: Source example 2; new backend `token-index-refresh-cursor` spec (new
launch with a worker, repeated unchanged Refresh byte-stable, unrelated
GraphBuild session ignored); E2E Refresh writes a GraphBuild session through
a `writeCursorSession` builder and sees the new point; existing Codex and
Claude Refresh cases stay green.

Behavior: a GraphBuild launch finishes after the last check → Refresh → its
parent and worker usage appear once; Refresh again changes nothing. The
checking indication stays “Checking for new usage…”. GraphBuild Refresh
reuses one known-session rule with `knownCursorSessions` and `taskSessions`
rather than adding a third copy.

Accepted proof: authored lint plus backend `usage-history/token-index-refresh-cursor`,
`token-index-refresh`, `repeated-checks`, `earlier-store-conversion`,
`usage-check-freshness`, `token-index-provisional`, `native-reader-gaps`,
`cursor-usage`, `cursor-coverage` and `cursor-token-index` (16 files, 47
tests) exit 0 at `2761f5a6` with the refactored uncommitted slice 7.
`token-index-refresh-cursor.spec.ts` brings a new GraphBuild launch's parent
and worker usage once (`responses: 2`, output `12`), leaves store bytes
unchanged on a repeated Refresh, and ignores an unrelated GraphBuild session.
Existing Codex and Claude Refresh specs stayed green. E2E
`configuration/system-settings-usage-graphbuild-refresh.spec.ts` writes a
later finished GraphBuild session and sees checking text `Checking for new
usage…` then the new point; `configuration/system-settings-usage-graphbuild.spec.ts`
stayed green after the shared Grok 4.7 index helper (2 tests, exit 0).
`usageRefresh.ts` is 75 lines.

### 8. Price this machine's GraphBuild history and validate natively
Type: Behavior
Status: done
Proof: Retained run record in this plan: backup path, import command and
report counts, the real dashboard GraphBuild cohort before and after, one
Refresh adding a finished launch that has `usage.json`, and `grok usage`
session totals compared with that session's `usage.json`.

Behavior: Terry's real store holds no GraphBuild tasks → back up
`~/.open-dough/dashboard/launch-history/usage.json`, run the offline import
from the landed revision with the `.node-version` Node → the dashboard's
GraphBuild cohort shows priced points for retained launches whose
`usage.json` exists; older launches without usage stay unavailable. Compare
one finished session's `usage.json` totals with `grok usage <session-id>` as
a control total, not a product feature; a mismatch is a collection defect to
fix before closing. This slice needs this Mac, GraphBuild sessions under
`~/.grok/agent-host/sessions`, and changes only the developer's local store
after the backup. Recovered GraphBuild tasks whose launch records are gone
are proved with fixtures in slice 1; this machine currently has none.

Accepted proof: live store backup `slice8-usage-store-backup.json` matched
sha256 `eeba198928015678af69956ab6eb687498b9053c3976801da7362d8a5f3778e4`.
The first offline import hung on `usageGit` in
`/Users/terryyin/Documents/stock analysis`; the store still matched the
backup. After the timeout fix, authored lint plus backend
`usage-history/usage-git-timeout` and `usage-history/recovered-tasks`
(2 files, 2 tests) exited 0 at `6173c23a` with uncommitted slice 8. Offline
import then exited 0: files 20226, tasks 5174, observations 670900, cursor
425. Worktree token index after import, `checkedAt`
`2026-12-24T16:54:39.468Z`, priced GraphBuild execution 3 / 257 unavailable,
refinement 4 / 147, ad-hoc 4 / 7, zero-index 0. Session
`7045c30f-1727-4d82-82dc-a1d86c5b5f96` `usage.json` totals match `grok usage`
(input 135200213, output 971421); the stored session has 41 responses and
the same inclusive input and output. Refresh exited 0 at
`2026-12-24T16:55:59.828Z`; every finished launch with `usage.json` was
already stored. After Refresh, GraphBuild Execution UI shows
`22 tasks · 19 usage unavailable` and points 9,329,057; 27,318,268;
43,433,900. After the refactor, authored lint plus the same backend command
(2 files, 3 tests) stayed exit 0. Native import, Refresh, control total and
UI were reused: the refactor left the 15s default and hung-cwd cache
unchanged. Live store left post-import, post-Refresh; backup retained.

## Local gates and execution discipline

Apply the linked [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written. Execution uses [Dough Execute Plan](../../../.agents/skills/dough-execute-plan/SKILL.md)
with independent post-change refactoring, affected proof, delivery and CI
observation; this preparation starts none of them.

Focused commands start with authored lint:

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- usage-history/token-index usage-history/retained-usage usage-history/cursor-usage usage-history/token-index-refresh`
- `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- system-settings-usage`
- `npm run --silent lint -- --authored && npm run --silent test:e2e -- configuration/system-settings-usage-tools.spec.ts`

Keep default timeouts, never use `test.slow()`, and apply MakeMe and
page-object selection before test edits. Backend and frontend usage specs
select MakeMe and not page objects; e2e usage specs select both. Reuse
`importHarness.ts` and add `writeCursorSession` as a data builder. For long
local macOS checks under [AGENTS.md](../../../AGENTS.md), verify AC with
`pmset -g batt` and run fully awake under `caffeinate -s -i`.

## Premises, observations and concerns

Observed in this checkout on 2026-12-24 at
`1e777ab0378ff672d51ee30d312e352869dc677d`. No product edits were made.

| Premise / consuming operation | Form and profile | Observation and result | Remainder |
| --- | --- | --- | --- |
| Usage still refuses GraphBuild | `readTokenIndex` via `npm run --silent test:dashboard:backend -- usage-history/token-index.spec.ts` in this worktree | 9 tests passed, including `refuses GET tool=cursor before reading usage`. | Slice 3 changes that expectation. |
| Retained GraphBuild launches are skipped | Read `retainedUsageTasks.ts` `if (record.session.host === "cursor") return undefined`; live store `~/.open-dough/dashboard/launch-history/usage.json` | Store holds 4124 tasks: claude 1292, codex 2832, cursor 0. | Slice 1. |
| Dashboard GraphBuild usage lives in agent-host `usage.json` | Directory listing of `~/.grok/agent-host/sessions` and `~/.grok/sessions` | 14 `usage.json` files under agent-host; 0 under `~/.grok/sessions`. | — |
| Launch session id joins GraphBuild usage | Join of `agent-launches.json` and launch-history cursor records to those session dirs | 423 unique local cursor launch session ids; 10 have `usage.json`, all launched 2026-12-16 onward; 2 session dirs without usage (`c166ed7a…` this preparation, `83e3af29…`); 411 have no GraphBuild session dir, including 2026-12-10/11 leftovers. No cloud cursor launches. | Older launches stay unavailable. |
| `usage.json` turns include workers with `turnId`; CLI turns do not | Read `usage.json` for `7045c30f-1727-4d82-82dc-a1d86c5b5f96` and `grok usage 7045c30f-1727-4d82-82dc-a1d86c5b5f96` | File: 41 turns (28 parent + 13 worker), session input 135200213 = sum of all turns; parent input 95142518; worker input 40057695; worker `turnId` prefix `usage:`. CLI: same session totals, 28 turns, no `turnId`, turn input sum 135200213; CLI turn 6 input 7793648 vs file parent turn 6 input 4153773. | Collection reads the file. |
| GraphBuild input is inclusive; cache writes unobserved; only `grok-4.7` | Scan of the 14 `usage.json` files | 165 turns, 46 worker turns, 0 cache-write turns, 0 inclusive-input failures. Dashboard sessions record `grok-4.7`. Effort sidecar is `grok-4.7` then `high` or `xhigh`. Three probe sessions have `primaryModelId` null and 0 input. | Fast/500k unpriced path is fixture-proved. |
| Recovered dashboard GraphBuild transcripts exist | Search of `~/.grok/agent-host/projects/*/agent-transcripts` for `Dashboard reporting context` and `host: cursor` | 11 such transcripts, all still in launch records; 10 of those have `usage.json`. 0 recovered dashboard GraphBuild transcripts currently lack a launch record. Four other `usage.json` files are `/tmp` probe sessions with no dashboard launch. `meta.json` has no story identity. | Slice 1 proves recovery with fixtures. |
| Rate card prices Grok 4.7 and lists Fast/500k at 2× | Fetch of https://docs.grok.com/build/agents-window/models-and-pricing on 2026-12-24 | Grok 4.7: input $2, cache write `-`, cache read $0.50, output $6. Fast 2×; 500k 2×; Fast+long-context 3×. | Execution re-reads the card on the day the tariff is written. |
| Existing Usage proofs run here | Authored lint plus backend token-index and retained-usage (9 tests), frontend `system-settings-usage-tool` (2 tests), e2e `configuration/system-settings-usage-tools.spec.ts` (1 test) | All passed in this worktree after `npm ci`. | Later slices run the GraphBuild cases they add. |
| Refresh listing cannot see `usage.json` | Read `nativeUsageFiles` and `changedSessions` | Traversal yields only `.jsonl` / `.jsonl.zst`. | Slice 2 adds GraphBuild listing. |
| Chart and page objects know two tools | Read `historyChartShapes.tsx`, `history-chart.css`, Usage page objects | Slot 0 circles, slot 1 triangles and `history-chart-trace-1`; `UsageToolName` is `"Codex" \| "Claude Code"`; empty prompt is “Select Codex or Claude Code to show its token index.” Checking text is already “Checking for new usage…”. | Slice 4. |

Concerns: none blocking. Slice-plan refinement was not needed: eight slices
at the limit, each Structure immediately before the Behavior it enables or,
for slice 6, immediately before Refresh; each Behavior has its own proof
loop; one common rule (host list → reader → tariff) rather than GraphBuild
special cases. Native proof in slice 8 needs this Mac with GraphBuild
sessions; that host condition is named in the slice, not a readiness block.

## Execution context

- Mode: story-branch. Checkout:
  `/Users/terryyin/git/open-dough/.worktrees/view-token-usage-for-dashboard-launched-cursor-t`.
  Branch: `cursor/view-token-usage-for-dashboard-launched-cursor-t`.
- Published claim at Take:
  `dceab19375a5304fd5ed845250443e52da4452ba`. Previously published base after
  slice 7:
  `6173c23a0a3f82bd81613fc1b0e7f1ad5f8d08be` on
  `origin/cursor/view-token-usage-for-dashboard-launched-cursor-t`.
- Replanning permission: existing planning authority preserved.
- CI: GitHub Actions `ci.yml` on `terryyin/open-dough`. Managed delivery
  attached observer `/tmp/dough-ci-501/watch-CgRnWm`.

## Learnings

- Recorded usage hosts (`usageHosts` in `usageRecords.ts`) and offered Usage
  tools (`usageTools`) stay separate until slice 3/4. Native agent-effort
  listing stays Codex and Claude after usage hosts admit `cursor`.
- GraphBuild recovered tasks come from parent transcripts under
  `~/.grok/agent-host/projects`; `usageScan.ts` already walks those
  transcripts. GraphBuild `usage.json` collection lives in `cursorUsage.ts`.
- Hosted `location: "cloud"` cursor launches stay out of retained usage
  tasks, matching the story's deferred cloud usage.
- `usageScan.ts` was 218 lines after slice 1. Slice 2 kept GraphBuild
  collection in `cursorUsage.ts`; scan is 232 lines.
- Slice 1 CI `dashboard-backend` failed because CLI import tests omitted
  GraphBuild transcript roots after the importer defaulted them. CLI import
  tests that compare a programmatic store with a CLI process must isolate
  those roots. Slice 2 adds `--cursor-session-root`; the same isolation
  applies to GraphBuild session usage roots.
- Direct `importUsageHistory` callers must pass `cursorSessionRoots`. Only
  the CLI defaults `<home>/.grok/agent-host/sessions`. The `--home`
  default-resolution case still omits explicit roots.
- Inclusive input mapping is shared by Codex and GraphBuild in
  `inclusiveUsageCounters.ts`. Codex still reports `total_tokens`.
  `usageScan.ts` is 232 lines after slice 2; GraphBuild collection lives in
  `cursorUsage.ts`. `usageTools` stays Codex and Claude until slice 3/4.
- `usageTools` in `dashboard/src/usageTokenIndex.ts` is both
  `requestedCohort` admission and the Usage view's offered tools, traces and
  slots. Slice 3 cannot accept `GET tool=cursor` through that one list
  without offering GraphBuild in Tools and adding a third chart trace. Keep
  the one host list: slice 3 adds `cursor` and keeps existing Codex and
  Claude view journeys green; slice 4 owns choosing GraphBuild, the empty
  prompt, and the unobserved Fast and long-context cohort note. The
  2026-12-24 Grok rate card still matches the plan.
- Fast or 500k GraphBuild models must stay unpriced before
  `tariffSubstitute.ts`; otherwise an unlisted `grok-4.7-fast` id would take
  the Grok 4.7 reference rate. Chart and e2e median selectors now derive
  later-trace classes from `usageTools` order. The empty prompt still names
  only Codex and Claude Code until slice 4.
- Slice 4 names GraphBuild in the empty Tools prompt from `usageTools` and
  `usageToolName`. GraphBuild's square-trace observation derives its chart
  slot from `usageTools` order and counts marks on the chart drawing, not
  the summary or key swatches. Direct E2E `importUsageHistory` callers pass
  `cursorSessionRoots`. A worker on another listed model remains slice 3
  route proof; the view includes that worker in the combined GraphBuild
  point.
- Slice 4 CI `e2e / shard 4/6` failed
  `e2e/terminals/agent-terminal-submit-and-close.spec.ts` because a page
  seen again joined an in-flight Working listing. A revealed machine
  overview read now asks afresh in `machineOverviewSchedule.ts`, matching
  an explicit fresh reread. Opening and regular visible polls stay
  unmarked.
- A GraphBuild launch with no usage record is Token index `unavailable` and
  counted; it is not a zero point. Codex and Claude answers keep
  `unavailable` at 0. A missing-worker partial needs a usage record plus
  evidence that a worker ran. Observed dashboard GraphBuild worker launches
  write `subagents/` ids matching `usage:` worker turns; slice 5 coverage
  proof uses that subagents evidence. `usageScan.ts` is 238 lines after
  calling GraphBuild coverage.
- Slice 6 moved Codex and Claude Refresh readings into
  `codexUsageReading.ts` and `claudeUsageReading.ts`. Shared `HostReading`
  helpers and the parsed `usageHistorySince` cutoff live in
  `usageRefreshReading.ts`. `usageRefresh.ts` is 67 lines. GraphBuild
  collection's `knownCursorSessions` and Refresh's `taskSessions` both
  collect a host's task session ids; slice 7 should reuse one rule when it
  adds GraphBuild Refresh.
- Slice 7 Refresh brings GraphBuild session usage for known launches.
  `taskSessions` lives in `usageRecords.ts`; `knownCursorSessions` delegates
  to it. GraphBuild collection already walks only known sessions, so Refresh
  does not filter observations again. Production Refresh defaults
  `cursorUsageRoots` and `cursorSessionUsageRoots`. GraphBuild worker turns
  stay on the parent session, so the task summary keeps one contribution
  with both turns. Refresh rereads known GraphBuild sessions and re-runs
  `cursorUsageCoverage` so replaced contributions keep recomputed gaps.
  Independent Grok 4.7 indices in GraphBuild backend and e2e specs share
  `dashboard/test-support/usage-history/graphBuildIndex.ts`. `usageRefresh.ts`
  is 75 lines.
- Slice 8 priced this Mac's GraphBuild history. A hung Git read in one
  checkout stalled the offline import; `usageGit` now times out at 15s and
  treats later reads of that folder as missing evidence. Live store
  GraphBuild counters live on `sessions`, not `observations`. Native Refresh
  added no new finished launch because import had already stored every
  launch with `usage.json`. The slice clock undercounted after the killed
  import left its run record open; reconstructed active time excluding that
  hang is about 8 minutes. The live store was left post-import and
  post-Refresh; the backup remains in the worktree evidence directory.
- Slice 8 CI `dashboard-frontend` failed
  `backlog-resolve-published.spec.ts` because a mounted Backlog case
  asserted `readAfresh` before `usePublishedConflictRead`'s effect ran.
  The published and no-task twins now poll `readAfresh`, matching the
  sibling case that already waits for that effect. Production
  `publishedConflictRead.ts` is unchanged.

## Story obligations

### G1. CallDynamicTool worker-ran evidence is unproved
Reported: slice 5 — "Worker-ran evidence from a parent Task or CallDynamicTool Task call is implemented in `cursorUsageCoverage.ts` `spawnedWorker`. The coverage spec proves the `subagents/` id path only."
Story clause: "If a worker ran and its usage is unavailable, show the observed parent usage and the coverage gap."
Disposition: proved by slice 5: `dashboard/backend-tests/usage-history/cursor-coverage.spec.ts:136` stores a GraphBuild launch whose worker ran as a `subagents/` id without worker usage, returns partial `missing-worker-evidence` with the parent index, and keeps it out of the average. Twelve dashboard GraphBuild transcripts on this Mac show that every launch with worker turns also wrote `subagents/` ids; CallDynamicTool Task appears on those same launches, so the promised gap still follows the proved subagents evidence.

### G2. Native Refresh adding a finished GraphBuild launch was not observed
Reported: slice 8 — "The plan asked Refresh to add a finished launch that has `usage.json`. Import had already stored every such launch. Refresh was observed. No live launch was fabricated."
Story clause: "Refresh also brings in the GraphBuild usage of known tasks' sessions written since the last check."
Disposition: proved by slice 7: `dashboard/backend-tests/usage-history/token-index-refresh-cursor.spec.ts:150` Refresh after a new GraphBuild launch stores parent and worker usage once; `e2e/configuration/system-settings-usage-graphbuild-refresh.spec.ts:174` sees the new GraphBuild point after Refresh. Native slice 8 Refresh ran (`slice8-usage-refresh.log` exit 0, `checkedAt` `2026-12-24T16:55:59.828Z`); `slice8-refresh-precheck.log` and `slice8-refresh-after.log` show every finished launch with `usage.json` already stored by import and none remaining unstored. The four leftover `usage.json` files are not dashboard launches (`slice8-probe-sessions.log`).

### G3. After-import Refinement and Ad hoc UI snapshots were still loading
Reported: slice 8 — "After-import UI for Refinement and Ad hoc was not retained as a loaded snapshot. After-import token index and after-Refresh UI cover those workflows."
Story clause: "Choose GraphBuild and Execution with All models and Any effort → each finished GraphBuild Execution launch is one point with its Token index."
Disposition: proved by slice 8: `slice8-cohort-after.log` after import shows refinement 4 priced / 147 unavailable and ad-hoc 4 priced / 7 unavailable, with zero-index 0; `slice8-ui/after-refresh-graphbuild-refinement.yml` and `slice8-ui/after-refresh-graphbuild-ad-hoc.yml` show those workflows loaded with priced points and usage-unavailable counts.

## Execution complete

Product advice: no change. GraphBuild Token index, collection, coverage and Refresh now follow the Codex and Claude Usage rules for finished local dashboard launches. Deferred GraphBuild cloud usage stays with SEED-339#carry-the-deferred-grok-build-cloud-behaviors.
