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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-read-published-sessions-in-one-git-batch/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"66b9f329808862668d8e68ed217a78b9e1dbd99aa69af6ab4962a19da71d019c","plan":"4047a000803eef63d6d284069ad4688247cb4aac39bf94eb25f2b19c57f8f67f"}}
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

#### Scope

Required behavior:

- The published-session read at a pinned revision takes the text of the
  session records its directory listing names from local Git by the listed
  blob IDs, in a number of Git processes that stays the same however many
  records the listing names.
- For the same revision and requested stories the read answers the same
  records in the same order as today: listed in name order, each validated
  against the record contract at its UUID's path, any other listed file
  skipped, and only the requested stories' records sent to the browser.
- A listed record whose object local Git cannot supply as text, missing or
  not textual, fails the whole read with today's local Git failure, never a
  shorter listing.
- Aborting the request stops the Git read and the read answers nothing.
- A record text already kept for the revision is not read from Git again:
  a repeated read at the same revision starts no Git process for it, and a
  read that finds some records kept asks Git only for the rest. Text the
  batch read stays available to every other read of that path at that
  revision.

Scope limits:

- Agent profile, done record, follow-up and single-file pinned reads keep
  their current per-file reads.
- Record text is still kept per revision; reusing unchanged blobs across
  revisions is not undertaken.
- The Board, the browser request and its response are unchanged.

#### Key examples

- **Many records, new revision.** The Review repository's trunk lists 673
  session records and none is kept for that revision → the Board asks for
  three visible stories' sessions → the read starts the same few Git
  processes it starts for one record and answers those stories' records in
  name order.
- **Several thousand records.** The same read over a listing of several
  thousand records starts the same number of Git processes.
- **Repeated read.** The first read at a revision finished → the same
  stories, or other stories, are asked for at that revision → no Git process
  starts and the answer comes from the kept texts.
- **Invalid neighbor.** The directory lists a `.json` file that is not a
  valid record, or sits at another session's path → it is skipped and the
  valid records are answered.
- **Unreadable object.** A listed record's blob is absent from the Review
  repository → the read fails with "Local Git could not read … from the
  Review repository." and no partial listing.
- **Cancelled request.** The browser abandons the request while Git is
  reading → the Git process is stopped and nothing is kept as an answer.

#### Evaluation

- Compare cold reads before and after on the same machine, with roughly 673
  records and again with several thousand. Show elapsed time improves at both
  sizes and the number of Git processes stays bounded independently of record
  count. Keep timing measurements out of pass/fail assertions.
