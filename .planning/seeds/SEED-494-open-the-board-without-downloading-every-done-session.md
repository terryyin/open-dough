---
id: SEED-494
status: active
planted: 2026-12-20
planted_during: SEED-491, measuring what the Dashboard transfers
trigger_when: selected from the product backlog
scope: one story
---

# SEED-494 — Open the Board without downloading every Done session

<a id="open-the-board-without-downloading-every-done-session"></a>

### Open the Board without downloading every Done session

**Identity:** SEED-494#open-the-board-without-downloading-every-done-session
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer roaming on a slow connection opens or refreshes the Board without
downloading the sessions they finished long ago. The cost of a visit follows
the work on screen and stays level as finished sessions accumulate.

#### What the measurement found

Measured on 2026-12-20 against the deployed Dashboard from its own host, with
`.planning/slice-plans/1017-slow-connection-budgets/live-cost.mjs` at
`1d7ad0221`. This was no slow connection, so the times do not count.

- A cold visit received 1.5–1.7 MB and a refresh about 0.75–0.84 MB. Scripts
  came from the cache on refresh, at under 100 bytes.
- Session data was the largest repeated part, about 450 kB on every visit and
  more than half of a refresh:
  - The machine's Sessions list took about 302 kB compressed for 1,004
    sessions. 998 of them were Done and took 296 kB. The 6 open ones compress
    to 7 kB, and those Done in the last 7 days to 45 kB.
  - The project's published session listing took 139 kB for 666 sessions.
- Once the Board is open, updates to both arrive as small changes. A refresh
  starts without any of it, because neither answer can be reused.
- The list grows with use: 160 sessions were marked Done in the last 7 days,
  and the oldest was 30 days old. Dropping only the Done message text had
  already been done and left this cost.

#### Recommended direction

Send open sessions with the Board, and the Done sessions only where a view
shows them, such as Recently done or an opened Done list. Letting a refresh
reuse an unchanged answer would also help, but a cold visit would still pay
for the whole history, so it comes second. Planning chooses the approach.

#### Scope

Covers the Sessions list of this machine and the published session listing on
a Board visit. Every Done session stays reachable, with its report, landing,
Follow up and history. Counts and unread reports stay right. Changes how much
is kept and how long are excluded.

The slow-connection comparison left open by
[SEED-491](https://github.com/terryyin/open-dough/blob/bb0db769c9c7f5ac6bbd2f8aa36bfd026b92035f/.planning/seeds/SEED-491-measure-and-guard-dashboard-performance-on-slow-connections.md)
belongs here: run the probe above from another machine on a real slow link
before and after the change, including a session that changes state and a
terminal exchange. Only the developer can arrange that link.

#### Key examples

- With 6 open sessions and 998 Done ones, opening the Board shows the open
  sessions and Recently done as today, and receives a small fraction of the
  present 450 kB of session data.
- With 500 more sessions marked Done, the same visit costs about the same.
- A developer opens an older Done session from its story or the Done list, and
  its report, landing and Follow up are there.
- Refreshing with nothing changed shows the same Board.
- A byte limit on a Board visit with a long Done history fails when the whole
  history travels again. The present limits use almost no history, so they do
  not catch this.
