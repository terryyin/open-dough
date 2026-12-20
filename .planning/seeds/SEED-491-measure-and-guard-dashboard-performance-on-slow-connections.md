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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1017-slow-connection-budgets/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d5751a25927fc1fd2cd5b33156af41618c3e3ef39de77edf9e7c536cd6622152","plan":"a83c34a72da48eb7fee6617308a54058a6d5ed5ea04660d9bfca017ab3f8649c"}}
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

#### Scope

Measure the deployed Dashboard from one visible browser tab on a real slow
Tailscale connection. Execution needs a remote client on that link, access
to the deployment and a session safe to observe and interact with. Record
the build, browser and viewport, link conditions, cache state, workload and
elapsed time so another developer can repeat the comparison.

Report time to a usable Board and bytes for cold open and warm refresh.
Separately report bytes per minute for idle, monitoring and terminal use.
Count both directions across the browser–Dashboard connection, including
background requests, open event streams and WebSocket traffic. Identify the
largest contributors by category. Keep only aggregate evidence because
requests and terminal output can expose private work.

Use the live baseline to choose representative, repeatable workloads and
set automated byte limits. Keep existing delivery checks and extend them
where possible. Label live and simulated results separately and explain
what each counter includes. Live timings and network conditions stay out
of CI verdicts. Exclude carrier billing, upstream GitHub traffic, performance
tuning and ongoing user telemetry.

On 2026-12-20 the developer closed this story on the measurement taken from
the Dashboard's own host. The comparison on a real slow connection, with the
state-change and terminal windows, moves to
[Open the Board without downloading every Done session](SEED-494-open-the-board-without-downloading-every-done-session.md#open-the-board-without-downloading-every-done-session).

#### Key examples

- With an empty browser cache, open a project with queued work. Time from
  navigation until a real Backlog card is readable and selectable. Verify
  selection works. Reload normally in the same tab with the cache retained
  and measure again. Report both transfers, even if little was reused.
- Leave the loaded Board visible and untouched, then watch a working session
  change state, then use an attached terminal. Give each activity its own
  interval and rate. An event on a still-open stream counts immediately.
  Include typed input and returned output without saving either.
- A repeatable session update arrives within budget. Extra transfer that
  pushes the same workload over budget fails with the activity, observed
  bytes and limit. Suppressing the update also fails, even at zero cost.
  A throttled local run alone leaves the live comparison outstanding.
