# Read published sessions in one Git batch

**Identity:** SEED-496#batch-published-session-reads

**Source:** [Read published sessions in one Git batch](../../seeds/SEED-496-batch-published-session-reads.md#batch-published-session-reads)

## Goal and scope

A developer opening the Board after a new main revision gets the published
sessions of the visible stories sooner: the published-session read takes the
listed records' text from local Git by their listed blob IDs in a number of Git
processes that does not grow with the listing.

Included: the batch read, its failure on an object Git cannot supply as text,
reuse of text already kept for the revision, cancellation, and the story's
before-and-after comparison.

Excluded, as the story's scope limits: agent profile, done record, follow-up
and single-file pinned reads keep their per-file reads; text stays kept per
revision and path; the Board, the browser request and its response are
unchanged.

Assumption: one batch's output stays under the local record read's 64 MiB
output limit. At about 0.83 KiB a record (569,572 bytes for 687 records at
`7d8465ede`) that is some 80,000 records.

## Architecture

- **Reuse (PFE).** `printedBlobs` in
  `dashboard/server/publishedProfileHistory.ts` already parses
  `git cat-file --batch` output and stops at the first object that is not a
  blob. Move it beside the tree reads in `dashboard/server/gitTreeFiles.ts`
  and use it from both places; write no second parser.
- **Local read.** `dashboard/server/localPinnedRecords.ts` gains the batch
  read beside `recordTextAt`: the listed blob IDs go to one
  `git cat-file --batch` through `localRecordGitCall`. An ID the output does
  not answer as a blob, or text holding a NUL, raises
  `PinnedRecordFailure("unavailable")`; an aborted signal rethrows the abort
  first, as the other local reads do.
- **Kept text.** `PinnedTexts` (`dashboard/server/pinnedTexts.ts`) answers a
  list of `ListedPath` in order: each text the memo holds under the path's
  existing local-record entry is used, the rest go to one batch read, and each
  text read is kept under that same entry, so `reader` and `blobReader` of the
  same path find it. `performPublishedSessionsRead` takes this list reader in
  place of the per-file reader and `mapPool`.
- No Accepted ADR or North Star topic bears on this change: ADR 0008 does not
  govern how the local read boundary invokes Git, and the Dashboard UX/UI North
  Star covers presentation, which is unchanged.

## Decisive premises

Observed in this workspace at `7d8465ede`, Node 24.21.0, Homebrew Bash 5, load
average about 6.4, through
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/observation/<scratch spec>`
with `GIT_TRACE2_EVENT` stubbed around the reads. The scratch spec was
reverted; its measuring part is retained as
[cold-read-measurement.spec.ts.txt](cold-read-measurement.spec.ts.txt).

| Premise | Consuming operation and result |
| --- | --- |
| The real read boundary (`boundaryFor` in `dashboard/backend-tests/support/heldBoardReads.ts`) answers `sessions=published` through the local per-record read, and a trace of Git starts observes it. | A listing of 5 records over a materialized repository started 11 Git processes (6 `ls-tree`, 5 `cat-file blob`); 700 records started 1,401. The trace file set by `vi.stubEnv("GIT_TRACE2_EVENT", …)` reached every one, read back with `gitTrace2Starts`. |
| A repeated read at the same revision starts no Git process today, also for other stories. | In the same runs the second read, naming the other story, added no Git start (the totals above cover both reads) and answered in 1 ms at 5 records, 33 ms at 700. |
| A listed `.json` record that is not text fails the whole read today. | With `binary.json` holding `a\0b` beside 5 valid records the read answered 502 `Local Git could not read .planning/sessions at <revision> from the Review repository.` |
| `git cat-file --batch` under `GIT_NO_LAZY_FETCH=1` answers a present blob ID as `<id> blob <size>`, its bytes and a newline, and an absent one as `<id> missing`, exiting 0. | `printf '%s\n%s\n' <blob id> <40 zeros> \| GIT_NO_LAZY_FETCH=1 git cat-file --batch` in this checkout (Git 2.50) printed `2a6bc231… blob 2694`, the text, then `0000… missing`; exit 0. Reading all 687 listed records this way took 0.12 s. |
| A materialized repository of several thousand records is practical for the comparison. | The measurement harness materialized and read 3,000 records in one 14 s run. |

Baseline for the comparison, same harness and machine: 673 records, cold read
1,928 ms, 1,347 Git starts; 3,000 records, 9,228 ms, 6,001 Git starts.

## Ordered slices

### 1. The listing reads its records in one Git batch

Type: Behavior
Status: done

Behavior: a verified revision lists session records and none is kept for it →
the Board asks for a story's published sessions → the read answers that
story's valid records in name order, having started the same number of Git
processes for a listing of 2 records as for one of 12, with no `ls-tree` or
`cat-file blob` per record. Asked again at that revision, for the same or
another story, it starts no Git process. A listed `.json` file that is not
text fails the read with 502 `Local Git could not read … from the Review
repository.`; a listed blob ID the repository lacks fails the batch read as
unavailable.

Proof:

- New cases in
  `dashboard/backend-tests/observation/published-session-listing-batch-read.spec.ts`
  through `boundaryFor`: Git starts, traced with `GIT_TRACE2_EVENT` and
  `gitTrace2Starts`, are equal for the two listing sizes and include one
  `cat-file --batch`; the repeated read adds none; the non-text record
  answers the 502 message. Timing is not asserted.
- The missing-object failure at the batch read itself, over a materialized
  repository with a blob ID it does not hold.
- The existing cases of
  `dashboard/backend-tests/review/published-session-listing.spec.ts` keep
  their expectations; only their `readListing` helper changes to supply the
  list reader.
- The published profile history specs stay green over the moved parser.

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/observation/published-session-listing-reuse.spec.ts backend-tests/observation/published-session-listing-batch-read.spec.ts backend-tests/review/published-session-listing.spec.ts backend-tests/review/published-session-listing-request.spec.ts backend-tests/intent/published-profile-history.spec.ts backend-tests/intent/published-story-history.spec.ts backend-tests/intent/published-story-history-semantics.spec.ts
```

### 2. Kept records are not read again, and a cancelled read keeps nothing

Type: Behavior
Status: done

Behavior: one listed record's text is already kept for the revision → the
list of that record and another is read → the kept text is answered as kept
and Git is asked only for the other, whose text the path's single reader then
answers without Git. With the request's signal aborted, the read rejects with
the abort, and a later read with a live signal asks Git for every record.

Proof: cases at `PinnedTexts` over a materialized repository, in
`dashboard/backend-tests/observation/retained-answers-heard.spec.ts` or a
sibling spec when that file's setup does not fit. The kept text is given a
value Git does not hold, so a re-read would show. Then the backend group
once, because the memo and its entries serve every pinned read.

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/observation
```

```sh
PATH=/opt/homebrew/bin:$PATH caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend
```

### 3. The cold read is compared at both sizes

Type: Behavior
Status: done

Behavior: the batch read is in place → the retained measurement harness reads
673 and 3,000 records cold on the same machine → elapsed time is lower than
the baseline at both sizes and the Git starts are the same at both.

Proof: copy
[cold-read-measurement.spec.ts.txt](cold-read-measurement.spec.ts.txt) to
`dashboard/backend-tests/observation/cold-read-measurement.spec.ts`, run it,
record elapsed time, Git starts and the load average beside the baseline in
this plan, and delete the copy. Under a load well above the baseline's 6.4,
measure the baseline again from `7d8465ede` in a scratch worktree so both
figures share the load. No maintained test asserts a time.

```sh
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/observation/cold-read-measurement.spec.ts
```

A result that does not improve at either size stops the story for review
before wrap-up.

Result at `86687252`, same harness and machine, load average 5.3:

| Records | Cold read before | Cold read after | Git starts before | Git starts after |
| --- | --- | --- | --- | --- |
| 673 | 1,928 ms | 108 ms | 1,347 | 2 |
| 3,000 | 9,228 ms | 432 ms | 6,001 | 2 |

The two starts are one `ls-tree` and one `cat-file --batch` at both sizes. The
second read, naming the other story, took 11 ms and 94 ms and started none.
The baseline was not measured again: the load was below the baseline's 6.4.

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) to every
authored or changed test. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Git processes independent of record count | 1 | Traced starts equal at two listing sizes |
| Same records, same order, requested stories only; invalid neighbor skipped | 1 | Existing listing cases, unchanged expectations |
| Unreadable object fails the whole read | 1 | Non-text record at the boundary; missing ID at the batch read |
| Repeated read starts no Git process | 1 | Traced starts of the second read |
| A read asks Git only for records not kept; text serves other reads of the path | 2 | `PinnedTexts` cases |
| Cancelled read keeps nothing | 2 | Aborted-signal case |
| Elapsed time improves at about 673 and several thousand records | 3 | Recorded comparison |

## Current decisions

- Record text stays kept per revision and path, one entry a record, as today;
  the batch changes how missing entries are filled, not what is kept.

## Learnings

- `runGit` decodes Git output as UTF-8, so `git cat-file --batch` sizes locate
  blobs only while the output holds no U+FFFD. `recordTextsOf` then reads each
  asked blob singly; `profileTextsAt` in `publishedProfileHistory.ts` keeps the
  unguarded parse it had before this story.
- Slice 2's cases are in
  `dashboard/backend-tests/observation/kept-record-texts-list-read.spec.ts`.
  The whole backend group passed once on them at `f4f36469` plus that spec:
  681 files, 2,582 tests, 439 s.
- `boundaryFor` mounts once per test, and the `GIT_TRACE2_EVENT` file exists
  only after Git first starts.

## Plan review

Refinement was not needed: three slices, each with one proof loop, over one
rule (fill what the memo lacks from one batch). This review found no remaining
slice-specific concern.

## Story obligations

### G1. A record with bytes that are not UTF-8 is cut short and hides later records
Reported: slice 1 — "Non-UTF-8 bytes without a NUL are not covered. `printedBlobs` re-encodes decoded output, so such a record could misalign the sizes"
Story clause: "For the same revision and requested stories the read answers the same"
Disposition: proved by slice 1: `dashboard/backend-tests/observation/published-session-listing-batch-read.spec.ts`, case "a batch read answers a blob that is not UTF-8 as its single read does, and its neighbours whole"; `recordTextsOf` reads each blob singly when the batch output holds U+FFFD, the only path from the batch to `PinnedTexts.listReader` and the listing

## Execution complete

Product advice: no change. The story's promises are delivered and proved, and
the comparison improved at both sizes. `profileTextsAt` in
`dashboard/server/publishedProfileHistory.ts` still parses batch output without
the guard for bytes that are not UTF-8; no such agent profile has been
observed, so no correction is planned.
