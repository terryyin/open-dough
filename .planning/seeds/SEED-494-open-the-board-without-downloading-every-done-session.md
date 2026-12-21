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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1021-open-the-board-without-done-history/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"52bfa03ea8b13f28cb351718d85a38087a8d8781ed0c02afac6b7448ffaded4b","plan":"6236e1df609a2537bd352132bfe52a8c5ac16e9de94cd549aee818f1f22e79be"}}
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

#### Direction

A visit brings the open sessions and only the Done sessions its views show:
those on the Board's story cards, those of the story being reviewed or
followed up, and the latest ones in an opened Recently done sessions list. On
the same data this is about 14 Done sessions and 11 kB instead of 299 kB.
Published sessions follow the shown Done stories, about 3 kB instead of 139 kB.

Letting a refresh reuse an unchanged answer was considered and left out. A
cold visit would still pay for the whole history, and what remains is small.

#### Scope

Covers the Sessions list of this machine and the published session listing on
a Board visit, on a refresh and while the Board stays open.

- Every Done session stays reachable with its report, landing, Follow up and
  history. Older ones arrive when the developer asks for them.
- Counts, unread reports and review marks are never wrong while history is
  still arriving. A view that needs it says so or waits.
- A failed history read leaves the open sessions and the rest of the Board
  usable and is tried again.

Excluded: how much history is kept and for how long, the other parts of a
visit such as scripts, images and the done catalog, and any new view or
search of old sessions.

The slow-connection comparison left open by
[SEED-491](https://github.com/terryyin/open-dough/blob/bb0db769c9c7f5ac6bbd2f8aa36bfd026b92035f/.planning/seeds/SEED-491-measure-and-guard-dashboard-performance-on-slow-connections.md)
belongs here: run the probe above from another machine on a real slow link
before and after the change, including a session that changes state and a
terminal exchange. Only the developer can arrange that link. The change can be
built and delivered without it, since the bytes above do not depend on the link.

#### Key examples

- With 6 open sessions and 998 Done ones, opening the Board shows the open
  sessions and Recently done as today, and receives less than 10% of the
  present 450 kB of session data.
- With 500 more sessions marked Done on other stories, the same visit costs
  about the same.
- A Backlog story with two Done sessions shows the count 2 on its card, and
  opening it lists both.
- A developer opens an older Done session from its story or the Done list, and
  its report, landing and Follow up are there.
- The developer opens Recently done sessions in the sidebar. The 20 latest
  appear, and scrolling to the end brings older ones until the history ends.
- A session on a shown story is marked Done. It leaves the open list and
  appears as Done on its story's card, without a moment in neither place.
- Refreshing with nothing changed shows the same Board.
- A byte limit on a Board visit with a long Done history fails when the whole
  history travels again. The present limits use almost no history, so they do
  not catch this.

<a id="prove-review-scope-while-sessions-are-read"></a>

### Prove Review scope while a story's sessions are still read

**Identity:** SEED-494#prove-review-scope-while-sessions-are-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1022-prove-review-scope-while-sessions-are-read/PLAN.md","assessment":"not-ready","reasons":["Decisive premise unobserved: no mounted Intent journey has yet been seen opening a session (card or bookmark) whose key Review scope does not list while only the story's published listing is held; observe it in the form slice 1 uses (or extend mountDoneStory with a held publishedListing) before execution."],"basis":{"document":"da523ec3d4822e979b67df4d14a3d06d6be29dbb899294a13153f606d8c81114","plan":"3309ffa148dd53f625dad9918995cf0f60b6ccbfda0a15b4aca5e05395fd4cb9"}}
```

**Plan:** [1022 Prove Review scope while a story's sessions are still read](../slice-plans/1022-prove-review-scope-while-sessions-are-read/PLAN.md)

#### Goal

A maintainer of the Dashboard is warned by the Intent tests when Review scope
stops naming a session chosen before the story's sessions are read, so the
Board's promise that a view needing unread history says so stays protected.

#### Scope

Test-only: mounted Intent specs through the existing page objects and
supplies cover a session chosen by opening while the story's published
sessions are still read, and the disabled "Reading sessions…" entry while only
this machine's history is outstanding. No product change, unless the new
proof exposes a real defect.
