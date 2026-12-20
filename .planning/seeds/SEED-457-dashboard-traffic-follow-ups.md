---
id: SEED-457
status: active
planted: 2026-12-03
planted_during: Terry selected two follow-ups from the deployed dashboard traffic observation
trigger_when: selected from the product backlog
scope: dashboard traffic follow-ups
---

# SEED-457 — Dashboard traffic follow-ups

## Starting evidence

The dashboard traffic baseline from
`SEED-338#observe-dashboard-traffic-after-optimization` is recoverable at
`289c9636a:docs/maintainer/dashboard-traffic-baseline.md`. After the Sessions
overview shrank, three candidates remained. The Board opening and refresh work is complete.
Session monitoring and unchanged story notes remain.

## Reading the remote dashboard while traveling

Terry reports very slow opening and rapid data loss while roaming. The slow
link is between the traveling browser and the remote server over Tailscale.
GitHub access, CLI limits and server connectivity are separate concerns.
Keeping one tab and avoiding reloads still leaves expensive live updates.
Keep the live Board useful and fresh with less transfer, first when opening
and tracking work, then during longer monitoring sessions.

<a id="use-less-roaming-data-while-monitoring-sessions"></a>

### Use less roaming data while monitoring sessions

**Identity:** SEED-457#use-less-roaming-data-while-monitoring-sessions
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1013-monitor-roaming/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6fcf6c94833f891df2358a3af9cddcf27b870feddca35d77a1400c82bc1ffee7","plan":"755b194cd5d7840e2b40349e5ae54d67d29d2f94a92d1b9e0e2b87c158f9b959"}}
```

**Goal** — A developer monitoring the remote dashboard while roaming spends
less data opening Sessions, reading notes and following a live terminal.

**Scope** — Bound the completed detail transferred on opening. Preserve
listing order, counts, status, Board placement, report freshness and follow-ups.
Avoid transferring unchanged notes while keeping the current refresh cadence.
Measure representative redraws and reduce traffic where worthwhile, preserving
terminal input and output fidelity for both negotiating and ordinary clients.
Only the browser-to-server link over Tailscale is in scope. Leave upstream Git,
GitHub and retention policy alone. Run long local checks awake on AC.

**Key examples**

- Of 990 Sessions, 986 are Done. Opening the overview leaves older reports
  on the server. The developer can page back, inspect a report and follow up
  with the latest context, even after an updated report.
- A project with 7,246 bytes of notes is polled again after 15 seconds. An
  unchanged answer leaves out the notes. After an edit the reader sees it.
- A terminal emits repeated full-screen redraws interspersed with keystrokes.
  A compatible client receives fewer bytes and the same ordered output,
  and input still works without compression.
