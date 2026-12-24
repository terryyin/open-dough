---
id: SEED-360
status: active
planted: 2026-11-14
planted_during: Terry asked to give Cursor usage its own story at the bottom of the backlog
trigger_when: selected from the product backlog
scope: story
---

# SEED-360 — View token usage for dashboard-launched Cursor tasks

<a id="view-cursor-task-token-usage"></a>

### View token usage for dashboard-launched Cursor tasks

**Identity:** SEED-360#view-cursor-task-token-usage

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-view-cursor-task-token-usage/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"637f250a256766a7cd69fc131955f08c7ea433aaba78fcf7c8f417e26c7ea20b","plan":"df5150466bdee09aed841e582d883eccf40121bc85c581bc62e36aee498b3eeb"}}
```

#### Goal

Terry, as the developer running Open Dough's dashboard, can check whether the
price-weighted usage of finished dashboard-launched **GraphBuild** tasks is
trending up or down for one launch workflow, and inspect any single task
behind the trend, as Codex and Claude Code tasks already allow in
[System settings → Usage](../../dashboard/src/SystemSettingsUsage.tsx). The
host identity stays `cursor`; the Usage view names the tool GraphBuild, as
the rest of the dashboard does. The trend is an observation under
[ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md); it
makes no improvement or billing claim.

#### Scope

**Required behavior**

- **GraphBuild cohort.** Tool offers GraphBuild beside Codex and Claude Code.
  The GraphBuild cohort follows every rule the delivered Codex and Claude
  Code cohorts follow: the population (finished `origin: dashboard` tasks of
  configured projects, retained launches and recovered dashboard tasks, each
  launch its own point), Launch workflow, Model and Effort filters from
  observed values, primary observed model and effort from the root session,
  the moving average, partial and unpriced handling, and task detail. Workers
  count at their own model's rates.
- **GraphBuild Token index.** A versioned GraphBuild reference tariff kept
  with the product source, read from
  [Grok Build models and pricing](https://docs.grok.com/build/agents-window/models-and-pricing)
  on the day it is written and named in the view. Per recorded turn, uncached
  input is weighted at the input rate, cache reads at the cache-read rate,
  cache writes at the input rate because that rate card lists no separate
  cache-write charge, and output at the output rate. Reasoning stays within
  output. The index is Grok 4.7 input-token equivalents; Grok 4.7 ran the
  GraphBuild sessions observed on 2026-12-24. Indices of different tools are
  not compared as one cost.
- **Collection.** Refresh and the offline import read GraphBuild's persisted
  session usage for known dashboard launches, including related continuations
  and worker turns the host records on that session. Each recorded turn
  counts once. An overlapping report or a retried collection does not add
  the same turn again. Store the reported usage and available settings in
  the shared usage records the Usage view already reads.
- **Coverage.** Measure the whole task where the host's usage records
  attribute the turns. When worker usage is recorded on the parent session,
  include it once. If a worker ran and its usage is unavailable, show the
  observed parent usage and the coverage gap. A GraphBuild launch whose
  usage record is missing, including an older launch kept in launch history
  from before collection, shows its usage as unavailable rather than zero.
- **Freshness.** Refresh also brings in the GraphBuild usage of known tasks'
  sessions written since the last check. The checking indication covers
  GraphBuild with the other tools.

**Required restrictions**

- A recorded Fast or 500k GraphBuild model stays unpriced rather than priced
  at standard rates. Fast costs twice the standard rate, and 500k context
  costs twice; a standard price would understate the index.
- Partial and unpriced tasks stay out of the moving average. Their missing
  usage would otherwise pull the trend down.

**Scope limits (deferred, not rejected)**

- Grok Build cloud launches and their usage contract, held with
  [Carry the Grok Build cloud behaviors the first launch left deferred](SEED-339-dashboard-cloud-agent-launches.md#carry-the-deferred-grok-build-cloud-behaviors).
- Cursor Admin API joins, CSV exports, enterprise OpenTelemetry, billing
  reconciliation, weekly-pool accounting, and live in-progress usage.
- Recovering usage for historical Cursor CLI sessions that left transcripts
  and no GraphBuild usage record.
- A per-category token breakdown in task detail.

**Boundary assumptions**

- The current interactive launcher starts GraphBuild (`cursor-agent`). A
  finished local dashboard launch records a session id that GraphBuild's
  `grok usage` and session usage store can answer.
- GraphBuild writes session totals and per-turn counters, including worker
  turns identified on the parent session, after turns complete. A Refresh
  after a task finishes can see that usage.
- The usage store keeps one machine-local document; this story adds no
  database ([ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)).
- When GraphBuild records only `grok-4.7` and not the Fast or 500k variant,
  the tariff prices that usage at the standard Grok 4.7 rates, and the
  GraphBuild cohort note names that Fast and long-context surcharges are not
  observed.

#### Key examples

1. **Cohort.** Choose GraphBuild and Execution with All models and Any
   effort → each finished GraphBuild Execution launch is one point with its
   Token index. Choosing Grok 4.7 keeps tasks whose root mostly ran on Grok
   4.7; a worker inside them is weighted at that worker model's rates.
2. **Once.** A finished GraphBuild launch whose parent session records parent
   and worker turns → Refresh → the point includes both, each turn once.
   Refreshing again over unchanged usage leaves the index and the stored
   history unchanged.
3. **Coverage gap.** A launch whose worker usage is unavailable appears
   partial with that gap, shows the observed parent usage, and stays out of
   the moving average. A launch with no usage record appears with usage
   unavailable, not as a zero point.
4. **Older launch.** An older GraphBuild launch kept in launch history, from
   before collection, shows its usage as unavailable rather than zero.
5. **Unpriced.** A turn recorded on a Fast or 500k model the tariff does not
   price → its task has no point and is counted as unpriced in the cohort
   note.
6. **Other tools unchanged.** Choosing Codex or Claude Code again shows the
   same points, average and tariff as before this story.

#### UI

Tool becomes a choice among Codex, Claude Code and GraphBuild, and switching
it keeps the other filters where their values still exist. The GraphBuild
cohort shows its tariff label and, when the host records only the standard
model id, the unobserved Fast and long-context note in words. The empty
Tools prompt and the Refresh checking text cover GraphBuild with the other
tools.

#### Architecture

Collection reads GraphBuild's persisted session usage for the launch's
recorded session id, beside the existing Codex and Claude readers, under the
same usage-store lock and contribution replacement. Adding GraphBuild makes
the Usage host list one representation. This follows
[ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
(one representation per concept),
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
(derived presentation over recorded evidence; launch records stay
machine-local) and
[ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md)
(native checks on real GraphBuild sessions). No Accepted ADR conflict was
found.

The November [Cursor research](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/dashboard-task-usage-research.md#cursor-cli-20261113-eacade1)
described Cursor CLI hooks and an optional Admin API join. The current
launcher is GraphBuild, which persists session and turn usage, including
worker turns on the parent session. That later evidence replaces the hook
collection path for this story.
