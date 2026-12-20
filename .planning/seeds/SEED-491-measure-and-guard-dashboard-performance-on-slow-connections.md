---
id: SEED-491
status: active
planted: 2026-12-20
planted_during: Follow-up to the dashboard roaming improvements and Sessions cleanup
trigger_when: selected from the product backlog
scope: one story
---

# SEED-491 — Measure and guard dashboard performance on slow connections

<a id="measure-and-guard-dashboard-performance-on-slow-connections"></a>

### Measure and guard dashboard performance on slow connections

**Identity:** SEED-491#measure-and-guard-dashboard-performance-on-slow-connections
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer using the dashboard over a slow roaming connection can tell how
long it takes to use the Board and how much data each activity consumes.
Maintainers can catch a regression before shipping it.

#### Starting evidence

The [Board measurements](https://github.com/terryyin/open-dough/blob/c64c84532a2fa51a91b25710f0f01ca6e6da9b56/.planning/slice-plans/1012-open-and-refresh-the-board-over-a-slow-connection/PLAN.md)
put initial JavaScript at about 344 kB compressed, down from 503 kB.
The [monitoring checks](https://github.com/terryyin/open-dough/blob/f728316c1693c41385229ae96a2700e1bd6501fc/.planning/slice-plans/1013-monitor-roaming/PLAN.md)
covered session updates, notes and terminal traffic. Neither result tells
us the total cost of using the deployed dashboard over Tailscale.

#### Outcomes

- Measure time until the Board is usable and bytes transferred on a cold
  open and a warm refresh over a real slow browser-to-server Tailscale link.
  Record connection conditions, cache state and workload for comparison.
- Report bytes per minute separately for an idle Board, active session
  monitoring and terminal use. Include both directions and streamed traffic.
  Identify the largest contributors without recording private content.
- Distinguish browser transfers from carrier usage and live measurements
  from simulations. Server-side GitHub access is outside this story.
- Use the baseline to set transfer budgets for repeatable workloads. Extend
  existing automated checks where possible. Show that an over-budget change
  fails with the affected activity, measured bytes and limit, while normal
  updates still arrive. Keep live network variability out of CI pass criteria.
