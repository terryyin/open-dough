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
overview shrank, three candidates remained. The stories below cover selective
Board refresh, unchanged Taken heads and unchanged story notes.

## Reading the remote dashboard while traveling

Terry reports very slow opening and rapid data loss while roaming. The slow
link is between the traveling browser and the remote server over Tailscale.
GitHub access, CLI limits and server connectivity are separate concerns.
Keeping one tab and avoiding reloads still leaves expensive live updates.
Keep the live Board useful and fresh with less transfer, first when opening
and tracking work, then during longer monitoring sessions.

The exploratory comparison used the deployed build at b3d0cc612, phone-sized
Chromium at 1 Mbps and 300 ms latency, pinned local reads and simulated
revision events. It excludes GitHub time, attribution, continuous stream bytes,
terminal output and tunnel overhead. Three paired runs showed 2.77 MB on cold
open and first cards at 5.8 s, versus 1.11 MB and 4.3 s with compression,
deferred portraits and split code. These are hypotheses for delivery.

<a id="open-and-refresh-the-board-over-a-slow-connection"></a>

### Open and refresh the Board over a slow connection

**Identity:** SEED-457#open-and-refresh-the-board-over-a-slow-connection
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-open-and-refresh-the-board-over-a-slow-connection/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"fec7aa03eebf9d32903b8d639188b0481559ca69fdb92075f6520fde308b38fa","plan":"242c377ae7c4aa03f54899be5efc6e67f9a0e0eb6b2635d9cda364693b746ce0"}}
```

A traveling developer can read the first cards sooner and follow new
publications without repeatedly paying for the whole Board. Bundle the
urgent changes together. Defer unseen portraits, Terminal and Review code,
compress Board JSON and refresh only affected records, including unchanged
Taken branch handling. Keep progress, navigation and recovery intact.

Compare cold opening and a session-only publication. Updating e7ce49efd
to a8ba7affd added one of 648 published sessions yet transferred 597 kB
in 17 successful Board reads. Compression alone still cost 190 kB.
This is the first priority even if later monitoring work is deferred.
No prerequisite. Most uncertainty concerns reuse across revisions.

#### Goal

Make the first useful Board and its updates affordable to a developer on
a slow metered browser connection while preserving freshness.

#### Scope

Keep all three columns, focus and paging, direct review links, live terminal
access, and the existing Git authority and disclosure boundaries. Cover cold
open and the same page receiving a new pin. No persistent storage of private
answers. Leave sessions history, notes and live terminal output to the next
story. Evaluate encoded response bytes separately from first-card latency.

#### Key examples

- Open Backlog on a phone. Cards appear without transferring hidden columns'
  portrait sheets or the optional Terminal and Review implementations. Reveal
  their views and the corresponding images and tools work.
- Request a large Board answer with gzip and receive the same data compressed.
  A client declining gzip still reads it. Streams deliver promptly.
- Publish one session beside hundreds of unchanged records. A live page can
  show it without downloading the entire list or other unchanged Board bodies.
  Recheck changed facts and moved branches. A new page or a missing baseline
  can always obtain a valid full answer. Never carry facts between projects.

<a id="use-less-roaming-data-while-monitoring-sessions"></a>

### Use less roaming data while monitoring sessions

**Identity:** SEED-457#use-less-roaming-data-while-monitoring-sessions
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer monitoring work can still reach older completed Sessions,
read current notes and use an interactive terminal without repeatedly
transferring unnecessary data. Bound the completed history on opening,
avoid unchanged note bodies and investigate terminal traffic, reducing
waste where measured while preserving interactive fidelity.

The overview carried 986 completed records among 990 (410 kB compressed).
A selected story repeated 7,246 B of notes every 15 s. Measure terminal
traffic separately with representative output. No prerequisite. This
second priority has greater uncertainty around retained history and live
redraws. Keep it independent of the Board opening improvements.
