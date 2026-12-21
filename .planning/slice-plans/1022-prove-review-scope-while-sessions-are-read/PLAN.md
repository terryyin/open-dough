# Prove Review scope while a story's sessions are still read

**Identity:** SEED-494#prove-review-scope-while-sessions-are-read

**Source:** [Prove Review scope while a story's sessions are still read](../../seeds/SEED-494-open-the-board-without-downloading-every-done-session.md#prove-review-scope-while-sessions-are-read)

## Source and provenance

A bounded test-strengthening correction from a Dough Intent Coverage report on
revision `e1ef40833285e095f2f5d6286cd2e70498e33efb`, the execution of
SEED-494#open-the-board-without-downloading-every-done-session. Its story and
plan are recoverable from the before-cleanup commit `0d5feed21`:
`.planning/seeds/SEED-494-open-the-board-without-downloading-every-done-session.md`
and `.planning/slice-plans/1021-open-the-board-without-done-history/PLAN.md`.

## Current findings

- Promise checked: "Counts, unread reports and review marks are never wrong
  while history is still arriving. A view that needs it says so or waits."
- Verdict: confirmed missing test path. In
  [IntentScopeSelect.tsx](../../../dashboard/src/IntentScopeSelect.tsx), the
  scratch fault reduced `named` to `listed`, dropping the reading name for a
  chosen session not listed yet.
  [intent-session-scope-history.spec.ts](../../../dashboard/frontend-tests/intent/intent-session-scope-history.spec.ts)
  and
  [intent-published-sessions-reading.spec.ts](../../../dashboard/frontend-tests/intent/intent-published-sessions-reading.spec.ts)
  still passed (9/9). A scratch mount of `IntentScopeSelect` with
  `sessions=[]`, `sessionsReading=true`, `chosen=["unlisted-key"]` read
  "Whole story" under the fault and "Reading sessions…" once restored.
- The last case of `intent-session-scope-history.spec.ts` covers a listed
  unread launch and asserts only `toContain("Reading sessions…")` on the
  scope's text, which the disabled entry in the open list can satisfy.
- Omitted transitions:
  1. A session chosen by opening (card or bookmark) while the story's
     published sessions are still read: closed Review scope reads exactly
     "Reading sessions…", then the session's name after the read.
  2. The disabled "Reading sessions…" entry while only this machine's history
     is outstanding and the published listing is already read.

## Goal and scope

A maintainer is warned by the mounted Intent specs when Review scope stops
naming an unlisted chosen session as being read, or stops offering the
disabled reading entry while only this machine's history is outstanding.

Included: mounted Intent specs through the existing page objects
([intent-story-compare-page.ts](../../../dashboard/frontend-tests/intent/intent-story-compare-page.ts);
review controls through
[reviewChangesPage.ts](../../../dashboard/test-support/reviewChangesPage.ts)
where they apply) and the existing supplies
([published-listing-supply.ts](../../../dashboard/frontend-tests/sessions/published-listing-supply.ts)
`hold`, [historyAnsweringMachine](../../../dashboard/frontend-tests/sessions/history-answering-machine.ts)).
Optionally tighten the history case to the exact name on the path it covers.

Excluded: any product change, unless the new proof fails for a real defect;
then execution stops for the developer under the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Preserved promises and constraints

- Every existing case in both specs keeps its promise and passes unchanged in
  meaning.
- Test rules from [AGENTS.md](../../../AGENTS.md#test-automation): MakeMe and
  page-object selection, default timeout, no `test.slow()`.
- Failures follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed in this plan's preparation worktree at `9024620fd`, 2026-12-21, with
scratch edits reverted afterwards. Command form, as the slice uses:
`env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR npm run --silent test:dashboard:frontend -- <spec>`.

| Premise | Slice | Status |
| --- | --- | --- |
| A mounted Intent journey opens a session Review scope does not list while only the story's published listing is held. | 1 | settled. A scratch spec mounted `mountDoneStory` with its first published listing held (scratch `await` in its `listPublishedSessions`). The Done card showed "Reading sessions…" and the retained follow-up "Follow up here" with Open in Intent (no Review session changes: no published record is known yet). After Open in Intent, closed scope read exactly "Reading sessions…" and `scopeNames()` was `["Whole story", "Reading sessions…"]`. Once the listing answered, closed scope read "Follow up here" and the names were Whole story, the execution and "Follow up here". |
| The new case fails without the behavior it proves. | 1 | settled. Same scratch spec with `named` reduced to `listed` in `IntentScopeSelect.tsx`: closed scope read "Whole story" while held. |
| No existing mounted case reaches that state, so none changes meaning. | 1 | settled. A scratch `throw` on `sessionsReading && listed.length < chosenSessions.length` left the whole frontend group green (403 files, 1285 tests, 217 s) and failed the scratch journey above. |
| While only this machine's history is held and the published listing is read, the list offers the disabled reading entry, which leaves after the read. | 1 | settled. Scratch logs in the last case of `intent-session-scope-history.spec.ts`: held, closed scope read "Reading sessions… — <close time>" (the listed unread launch), the names ended with "Reading sessions…" and that option had `aria-disabled="true"`; after `settle("answer")`, closed scope read "Still open here" and no name was "Reading sessions…". |

## Outside-in proof

| Promise | Owner | Proof |
| --- | --- | --- |
| A chosen session not listed while the published sessions are read is named "Reading sessions…" by closed Review scope, then by its name | Slice 1 | New case in `intent-session-scope-history.spec.ts`: with the first published listing held, Open in Intent on the Done card's retained follow-up; closed scope text equals "Reading sessions…" and `scopeNames()` equals Whole story and the reading entry; after the listing answers, `expectIntentAt(retainedName)` and no reading entry. Reverting `named` to `listed` fails it |
| The disabled "Reading sessions…" entry appears while only this machine's history is outstanding | Slice 1 | Its own case, "Review scope ends with a disabled reading entry until its story's launches are read", sharing the last history case's setup: while the machine's history is held, `scopeNames()` ends with "Reading sessions…" and `scopeOption("Reading sessions…")` has `aria-disabled="true"`; after `settle("answer")` no name is "Reading sessions…" |
| A chosen unread launch is named exactly while it is read (optional) | Slice 1 | Last history case asserts the closed scope's exact trimmed text, "Reading sessions… — <the record's close time>", instead of `toContain` |

## Current decisions

- One test-only slice.
- The opening is Open in Intent on the Done card's retained follow-up
  (`retained`, "Follow up here"). Session cards are the only openings that
  choose a session, and Review session changes needs a published record,
  which a held listing has not supplied.
- `mountDoneStory` gains a way for a case to hold its first published
  listing, built on `publishedListing(...).hold()`; its default stays an
  immediate answer.
- After the held read answers, wait on the closed scope text before reading
  `scopeNames()`.

## Slices

### 1. Review scope names unread chosen sessions in its tests
Type: Behavior
Status: done
Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/intent`, plus a scratch revert of `named` to `listed` in `IntentScopeSelect.tsx` that the new case fails, restored before delivery.

Behavior: the story's published sessions are held → a developer chooses Open
in Intent on the Done card's retained follow-up → closed scope reads exactly
"Reading sessions…", then the follow-up's title and no reading entry once the
read answers. Only this machine's history is held → a developer opens Review
scope → the list ends with the disabled reading entry, gone once the history
is read.

## Learnings

- Accepted proof on the refactored candidate: the slice's lint and Intent
  command plus the two edited `recently-done-card-membership*` specs, 424
  tests in 163 files passed. In `intent-session-scope-history.spec.ts`,
  scratch faults in `IntentScopeSelect.tsx` each failed only the owning case:
  `named` reduced to `listed` (closed scope read "Whole story"), the reading
  entry dropped once a session is listed, and the entry left enabled.
- While only a launch kept under another story is outstanding, the list has
  no disabled entry: every session of the story is already listed, one of them
  as "Reading sessions… — <close time>".

## Story obligations

### G1. The disabled state was not fault-tested on its own
Reported: slice 1 — "I did not fault-test promise 3's exact text, or the aria-disabled assertion on its own."
Story clause: "the list ends with a disabled "Reading sessions…" entry"
Disposition: proved by slice 1: scratch `disabled: false` fails only "Review scope ends with a disabled reading entry until its story's launches are read"; promise 3 compares the whole closed text with `toBe`

## Refinement and readiness

Refinement not needed: one bounded test-only slice with mapped proof and its
decisive premises settled in mounted form. No concern remains.

## Execution complete

Product advice: no change; the delivered tests settle the omitted transitions, and no correction or follow-up is needed.
