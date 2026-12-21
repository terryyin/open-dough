# Prove Review scope while a story's sessions are still read

**Identity:** SEED-494#prove-review-scope-while-sessions-are-read

**Source:** [Prove Review scope while a story's sessions are still read](../../seeds/SEED-494-open-the-board-without-downloading-every-done-session.md#prove-review-scope-while-sessions-are-read)

## Source and provenance

A bounded test-strengthening correction from a Dough Intent Coverage report on
revision `e1ef40833285e095f2f5d6286cd2e70498e33efb`, the execution of
[Open the Board without downloading every Done session](../../seeds/SEED-494-open-the-board-without-downloading-every-done-session.md#open-the-board-without-downloading-every-done-session)
under plan `.planning/slice-plans/1021-open-the-board-without-done-history/PLAN.md`
at `e1ef40833`. That plan folder is removed at the story's wrap-up; read it
from the commit before that cleanup.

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

| Premise | Slice | Status |
| --- | --- | --- |
| A mounted Intent journey can open a session (card or bookmark) whose key the story's scope does not list while the published listing is held, reaching `sessionsReading` with an unlisted chosen key. The existing last history case reaches that state through the Done card's Review session changes while the machine's history is held; whether the same or another opening reaches it while only the published listing is held is not observed. `mountDoneStory` in [intent-session-review-mount.ts](../../../dashboard/frontend-tests/intent/intent-session-review-mount.ts) has no hold on its first published listing. | 1 | open |

## Outside-in proof

| Promise | Owner | Proof |
| --- | --- | --- |
| A chosen session not listed while the published sessions are read is named "Reading sessions…" by closed Review scope, then by its name | Slice 1 | New case: closed scope text equals "Reading sessions…" under a held listing, then the session's name after `settle()`; reverting `named` to `listed` fails it |
| The disabled "Reading sessions…" entry appears while only this machine's history is outstanding | Slice 1 | New or tightened case: `scopeNames()` includes "Reading sessions…" with `aria-disabled="true"` while the machine's history is held and the listing is read, and it leaves after the read |
| A chosen unread launch is named exactly while it is read (optional) | Slice 1 | Last history case asserts the exact closed scope text instead of `toContain` |

## Current decisions

- One test-only slice. Test support may gain a held first published listing
  for `mountDoneStory` through `publishedListing`, if the journey needs it.

## Slices

### 1. Review scope names unread chosen sessions in its tests
Type: Behavior
Status: planned
Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/intent`, plus a scratch revert of `named` to `listed` in `IntentScopeSelect.tsx` that the new case fails, restored before delivery.

Behavior: the story's published sessions (or only this machine's history) are
held → a developer opens a session or opens Review scope → closed scope reads
exactly "Reading sessions…" for an unlisted chosen session and the list offers
the disabled reading entry, then the session's name and no reading entry once
the read answers.

## Refinement and readiness

Refinement not needed: one bounded test-only slice with mapped proof. Remaining
concern: the decisive premise above is unobserved in mounted form.
