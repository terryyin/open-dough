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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can inspect the usage that a dashboard-launched
Cursor task reports and see how much of the task the measurement covers.

Extend the [dashboard usage view](../../dashboard/src/SystemSettingsUsage.tsx) (System settings → Usage)
to Cursor story workflows and ad hoc tasks on the current interactive launcher.
Persist the reported usage and available settings. Measure the whole task where
requests can be attributed. Include related continuations and late worker usage.
Store usage in the shared usage records the Usage view already reads.

#### Key examples

- The dashboard retains parent-turn usage with the launch's settings. An
  overlapping hook report or a retried collection counts that usage once.
- When reliable evidence ties a worker's usage to the task, the dashboard
  includes it once. If worker usage is unavailable, the dashboard shows the
  observed parent usage and the coverage gap.
- An older launch kept in launch history, from before collection, shows its
  usage as unavailable rather than zero.

The [Cursor research](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/dashboard-task-usage-research.md#cursor-cli-20261113-eacade1)
identifies local parent hooks and an optional Admin API join by each child
conversation ID. Verify the join on an eligible account if available. Preserve
useful parent coverage without that access. Cloud Agents has a different
launch and usage contract, now held with the other deferred Grok Build cloud
behaviors in [Carry the Grok Build cloud behaviors the first launch left deferred](SEED-339-dashboard-cloud-agent-launches.md#carry-the-deferred-grok-build-cloud-behaviors).

The Usage view chooses a tool by host and weighs it under that tool's
versioned tariff (`dashboard/server/usageTariffs.ts`). The host list is still
repeated in `usageTools` (`dashboard/src/usageTokenIndex.ts`) and in the host
schemas of `dashboard/server/usageRecords.ts`; adding Cursor should make it
one representation first. `dashboard/server/usageContributions.ts` is at the
file-size limit, so its token arithmetic needs its own module before it grows.
