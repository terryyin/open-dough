---
id: SEED-496
status: active
planted: 2026-12-21
planted_during: SEED-494 follow-up on the cost of reading published sessions
trigger_when: selected from the product backlog
scope: one story
---

# SEED-496 — Read published sessions in one Git batch

<a id="batch-published-session-reads"></a>

### Read published sessions in one Git batch

**Identity:** SEED-496#batch-published-session-reads
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer opening the Board after a new main revision sees the published
sessions for the visible stories sooner, even as the project accumulates
session history.

#### Baseline and decision

The [SEED-494 execution](https://github.com/terryyin/open-dough/blob/c5dad28ce0d9beae736eb8c224cf186da78761bf/.planning/sessions/ddb2e0a0-591c-4777-91d0-871a80acac41.json)
reduced the data sent to the browser. The server still reads the entire
directory before filtering by story. The first local read of 673 records at
a new revision started two Git processes per record and took about 1.3 s on
the developer's Mac. One busy CI run exceeded 5 s. These observations describe
the session read. The Board can already show its first card before it finishes.

Use the blob IDs from the pinned directory listing to batch local reads.
The Dashboard already uses `git cat-file --batch` in
`dashboard/server/publishedProfileHistory.ts`.

#### Evaluation

- Compare cold reads before and after on the same machine, with roughly 673
  records and again with several thousand. Show elapsed time improves at both
  sizes and the number of Git processes stays bounded independently of record
  count. Keep timing measurements out of pass/fail assertions.
- For the same revision and requested stories, return the same records in the
  same order. Preserve validation, handling of unreadable objects, cancellation
  and cache reuse. Keep the browser response limited to requested stories.
